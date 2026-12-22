<script setup lang="ts">
import { useRichText } from '~/composables/useRichText'

const route = useRoute()
const toast = useToast()
const { user } = useBlueskyAuth()

const userHandle = computed(() => String(route.params.handle || ''))
const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined

const loadingMore = ref(false)
const followLoading = ref(false)
const extraPosts = ref<Array<Record<string, any>>>([])
const pageCursor = ref<string | null>(null)
const endReached = ref(false)
const followUri = ref<string | null>(null)
const endOfList = ref<HTMLElement | null>(null)

let observer: IntersectionObserver | null = null

const { data: profileData, pending: profilePending, error: profileError } = await useAsyncData(
    () => `profile-${userHandle.value}`,
    () => $fetch<{ profile: Record<string, any> }>('/api/profile', {
        headers,
        query: { actor: userHandle.value },
    }),
    { watch: [userHandle] },
)

const { data: initialFeedData, pending: feedPending } = await useAsyncData(
    () => `profile-feed-${userHandle.value}`,
    () => $fetch<{ feed: Array<Record<string, any>>, cursor: string | null }>('/api/profile/feed', {
        headers,
        query: { actor: userHandle.value, limit: 50 },
    }),
    { watch: [userHandle] },
)

const userProfile = computed(() => profileData.value?.profile ?? null)
const isOwnProfile = computed(() => Boolean(user.value?.did && userProfile.value?.did === user.value.did))
const isFollowing = computed(() => Boolean(followUri.value))

const bioText = computed(() => (userProfile.value?.description as string) || '')
const { segments } = useRichText(bioText.value, userProfile.value?.descriptionFacets)

function filterAuthorFeed(items: Array<Record<string, any>>) {
    return items.filter(item => !item?.post?.record?.reply)
}

const timelineData = computed(() => [
    ...filterAuthorFeed(initialFeedData.value?.feed ?? []),
    ...extraPosts.value,
])

watch(
    [profileData, initialFeedData],
    ([prof, feed]) => {
        followUri.value = prof?.profile?.viewer?.following ?? null
        extraPosts.value = []
        pageCursor.value = feed?.cursor ?? null
        endReached.value = !feed?.cursor
    },
    { immediate: true },
)

async function toggleFollowingUser() {
    const targetDid = userProfile.value?.did as string | undefined
    if (!targetDid || followLoading.value || isOwnProfile.value)
        return

    followLoading.value = true
    try {
        const res = await $fetch<{ following: boolean, uri: string | null }>('/api/profile/follow', {
            method: 'POST',
            body: {
                subjectDid: targetDid,
                followUri: followUri.value,
            },
        })
        followUri.value = res.uri
        toast.info({
            title: res.following ? 'Following' : 'Unfollowed',
            message: res.following
                ? `You are now following @${userProfile.value?.handle}`
                : `Unfollowed @${userProfile.value?.handle}`,
        })
    }
    catch (error: any) {
        toast.error({
            title: 'Follow failed',
            message: error?.data?.statusMessage || 'Could not update follow status.',
        })
    }
    finally {
        followLoading.value = false
    }
}

async function fetchMore() {
    if (feedPending.value || loadingMore.value || endReached.value || !pageCursor.value)
        return

    loadingMore.value = true
    try {
        const response = await $fetch<{ feed: Array<Record<string, any>>, cursor: string | null }>('/api/profile/feed', {
            query: {
                actor: userHandle.value,
                cursor: pageCursor.value,
                limit: 50,
            },
        })

        extraPosts.value.push(...filterAuthorFeed(response?.feed ?? []))

        if (response?.cursor) {
            pageCursor.value = response.cursor
            endReached.value = false
        }
        else {
            pageCursor.value = null
            endReached.value = true
            observer?.disconnect()
        }
    }
    catch (error) {
        console.error('Error fetching author feed:', error)
    }
    finally {
        loadingMore.value = false
    }
}

onMounted(() => {
    if (endReached.value || !endOfList.value)
        return

    observer = new IntersectionObserver(
        async (entries) => {
            if (entries[0]?.isIntersecting && !loadingMore.value && !endReached.value) {
                await fetchMore()
            }
        },
        { rootMargin: '100px 0px' },
    )

    observer.observe(endOfList.value)
})

onBeforeUnmount(() => {
    observer?.disconnect()
})
</script>

<template>
    <div>
        <p v-if="profilePending && !userProfile" class="has-text-centered py-5">
            Cargando perfil...
        </p>

        <div v-else-if="profileError" class="notification is-danger is-light">
            {{ profileError.message }}
        </div>

        <template v-else-if="userProfile">
            <div class="post-header">
                <button class="button is-text">
                    <span class="icon is-small">
                        <font-awesome :icon="['fa', 'arrow-left']" class="list-icon" />
                    </span>
                    <span>Back</span>
                </button>
            </div>
            <br/>
            <div id="banner">
                <img v-if="userProfile.banner" :src="userProfile.banner" :alt="`${userProfile.handle} banner`">
            </div>

            <div id="user-profile">
                <figure class="image is-96x96 user-avatar">
                    <img v-if="userProfile.avatar" :src="userProfile.avatar"
                        :alt="userProfile.displayName || userProfile.handle">
                </figure>

                <div class="columns">
                    <div class="column">
                        <p class="title is-4">
                            <span>{{ userProfile.displayName || userProfile.handle }}</span>
                        </p>
                        <p class="subtitle is-6">
                            <span>@{{ userProfile.handle }}</span>
                        </p>
                    </div>

                    <div class="column">
                        <div class="field is-grouped is-grouped-right">
                            <button type="button" class="button">
                                <font-awesome :icon="['fas', 'share-nodes']" />
                            </button>
                            <button v-if="!isOwnProfile" type="button" class="button"
                                :class="{ 'is-danger': isFollowing }" :disabled="followLoading"
                                @click="toggleFollowingUser">
                                {{ isFollowing ? 'Unfollow' : 'Follow' }}
                            </button>
                            <button v-else type="button" class="button">
                                Edit profile
                            </button>
                        </div>
                    </div>
                </div>

                <div class="bio-container mb-4" style="white-space: pre-wrap;">
                    <template v-for="(segment, i) in segments" :key="i">
                        <NuxtLink v-if="segment.isMention()"
                            :to="{ name: 'profile-handle', params: { handle: segment.mention?.did } }">
                            {{ segment.text }}
                        </NuxtLink>
                        <NuxtLink v-else-if="segment.isTag()" :to="`/hashtag/${segment.tag?.tag}`">
                            {{ segment.text }}
                        </NuxtLink>
                        <a v-else-if="segment.isLink()" :href="segment.link?.uri" target="_blank"
                            rel="noopener noreferrer nofollow">
                            {{ segment.text }}
                        </a>
                        <span v-else>{{ segment.text }}</span>
                    </template>
                </div>

                <hr>

                <div class="columns">
                    <div class="column">
                        <div class="level">
                            <div class="level-item has-text-centered">
                                <div>
                                    <p class="heading">Following</p>
                                    <p class="subtitle">{{ userProfile.followsCount ?? 0 }}</p>
                                </div>
                            </div>
                            <div class="level-item has-text-centered">
                                <div>
                                    <p class="heading">Followers</p>
                                    <p class="subtitle">{{ userProfile.followersCount ?? 0 }}</p>
                                </div>
                            </div>
                            <div class="level-item has-text-centered">
                                <div>
                                    <p class="heading">Posts</p>
                                    <p class="subtitle">{{ userProfile.postsCount ?? 0 }}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ul>
                <Post v-for="item in timelineData" :key="item.post?.cid || item.post?.uri" :post="item" />
            </ul>

            <div ref="endOfList" style="height: 1px;" />

            <p v-if="feedPending || loadingMore" class="has-text-centered is-size-7 py-3">
                Cargando publicaciones...
            </p>
        </template>
    </div>
</template>

<style scoped>
figure.user-avatar {
    margin-bottom: 1rem;
}

#user-profile {
    position: relative;
    top: -3rem;
    margin-left: 1rem;
}

#user-profile figure img {
    border: 0.2rem solid white;
    border-radius: 10%;
}
</style>