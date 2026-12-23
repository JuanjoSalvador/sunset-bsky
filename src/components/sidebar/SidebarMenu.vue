<script setup lang="ts">
const emit = defineEmits(['logoutSuccess'])
const feedStore = useFeedStore()
const { user } = useBlueskyAuth()
const { count, clear: clearUnread, startPolling, stopPolling } = useUnreadNotifications()

const profile = computed(() => user.value?.profile ?? null)

const loggingOut = ref(false)

onMounted(() => {
    startPolling()
})

onBeforeUnmount(() => {
    stopPolling()
})

async function logout() {
    if (loggingOut.value)
        return

    loggingOut.value = true
    try {
        await $fetch('/api/auth/logout', { method: 'POST' })
        user.value = null
        clearUnread()
        stopPolling()
        emit('logoutSuccess')
        await navigateTo('/login')
    }
    catch (error) {
        console.error('Logout failed:', error)
    }
    finally {
        loggingOut.value = false
    }
}

async function refreshFeed(feed: string) {
    window.scrollTo({
        top: 0,
        behavior: 'smooth',
    })

    if (feed === 'home') {
        if (typeof feedStore.reset === 'function') {
            feedStore.reset()
        }
        await feedStore.fetchFeed()
    }
}
</script>

<template>
    <div class="sidebar">
        <ul class="list-buttons">
            <li>
                <NuxtLink to="/" class="button" active-class="active" @click="refreshFeed('home')">
                    <span class="icon is-small">
                        <font-awesome :icon="['fas', 'house']" class="list-icon" />
                    </span>
                    <span>Home</span>
                </NuxtLink>
            </li>
            <br>
            <li>
                <NuxtLink to="/notifications" class="button nav-link is-relative" active-class="active">
                    <span class="icon is-small">
                        <font-awesome :icon="['fas', 'bell']" class="list-icon" />
                    </span>
                    <span>Notificaciones</span>
                    <span v-if="count > 0" class="tag is-danger is-rounded ml-2">
                        {{ count > 99 ? '99+' : count }}
                    </span>
                </NuxtLink>
            </li>
            <br>
            <li>
                <NuxtLink v-if="profile" :to="{ name: 'profile-handle', params: { handle: profile.handle } }"
                    class="button nav-link is-relative" active-class="active">
                    <span class="icon is-small">
                        <font-awesome :icon="['fas', 'circle-user']" class="list-icon" />
                    </span>
                    <span>Profile</span>
                    <span v-if="count > 0" class="tag is-danger is-rounded ml-2">
                        {{ count > 99 ? '99+' : count }}
                    </span>
                </NuxtLink>
            </li>
            <br>
            <li>
                <button type="button" class="button" :class="{ 'is-loading': loggingOut }" :disabled="loggingOut"
                    @click="logout">
                    <span class="icon is-small">
                        <font-awesome :icon="['fas', 'right-from-bracket']" class="list-icon" />
                    </span>
                    <span>Logout</span>
                </button>
            </li>
        </ul>

        <hr>

        <h3 class="subtitle is-4">
            Sunset
        </h3>
        <p>
            An experimental Bluesky client, made by
            <NuxtLink :to="{ name: 'profile-handle', params: { handle: 'jsalvador.me' } }">
                Juanjo Salvador
            </NuxtLink>
        </p>
        <br>
        <ul class="social-links">
            <li>
                <a href="https://github.com/JuanjoSalvador/sunset-bsky/">
                    <span class="icon is-small">
                        <font-awesome :icon="['fab', 'github']" class="list-icon" />
                    </span>
                    <span class="social-link-button">Github</span>
                </a>
            </li>
            <li>
                <NuxtLink :to="{
                    name: 'profile-handle',
                    params: { handle: 'sunset-bsky.bsky.social' },
                }">
                    <span class="icon is-small">
                        <font-awesome :icon="['fab', 'bluesky']" class="list-icon" />
                    </span>
                    <span class="social-link-button">Bluesky</span>
                </NuxtLink>
            </li>
        </ul>
        <br><br>
        <Announcement />
    </div>
</template>

<style scoped>
.list-icon {
    margin-right: 0em;
}

.sidebar {
    position: sticky;
    top: 4rem;
}

.button {
    border: none !important;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.social-links li {
    margin-right: 0.5em;
    float: left;
}

.social-link-button {
    position: relative;
    margin-left: 0.5em;
    top: -0.1em;
}

.active {
    background-color: lightslategrey;
}
</style>