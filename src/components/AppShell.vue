<script setup lang="ts">
// Rahmen für angemeldete Seiten: oben Titel und Konto-Menü, dazu die vier Bereiche.
// Am Handy unten als Leiste, ab 600 px links an der Seite (ab 1024 px mit Text).
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import { getUserName, signOut } from '@/auth/okta'
import { icons } from './icons'

const areas = [
  { to: '/', title: 'Training', icon: icons.training },
  { to: '/plans', title: 'Pläne', icon: icons.plans },
  { to: '/progress', title: 'Fortschritt', icon: icons.progress },
  { to: '/exercises', title: 'Übungen', icon: icons.exercises },
]

const route = useRoute()
const { width } = useDisplay()
const phone = computed(() => width.value < 600)
const narrowRail = computed(() => width.value < 1024)

const userName = ref<string | null>(null)

onMounted(() => {
  // Der Name ist nur Anzeige. Klappt das nicht, geht es trotzdem weiter.
  getUserName()
    .then((name) => (userName.value = name))
    .catch(() => (userName.value = null))
})
</script>

<template>
  <v-app-bar flat border="b" color="background">
    <v-app-bar-title>
      <h1 class="shell-title">{{ route.meta.title }}</h1>
    </v-app-bar-title>

    <v-menu>
      <template #activator="{ props }">
        <v-btn v-bind="props" :icon="icons.account" variant="text" aria-label="Konto" />
      </template>
      <v-list min-width="220">
        <v-list-subheader v-if="userName">Angemeldet als {{ userName }}</v-list-subheader>
        <v-list-item to="/settings" title="Einstellungen" />
        <v-list-item title="Abmelden" data-test="abmelden" @click="signOut" />
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-bottom-navigation v-if="phone" grow tag="nav" aria-label="Bereiche">
    <v-btn v-for="area in areas" :key="area.to" :to="area.to" color="brand-text">
      <v-icon :icon="area.icon" />
      <span class="shell-label">{{ area.title }}</span>
    </v-btn>
  </v-bottom-navigation>

  <v-navigation-drawer
    v-else
    permanent
    tag="nav"
    aria-label="Bereiche"
    :rail="narrowRail"
    rail-width="72"
    width="220"
  >
    <v-list nav>
      <v-list-item
        v-for="area in areas"
        :key="area.to"
        :to="area.to"
        :prepend-icon="area.icon"
        :title="area.title"
        :aria-label="area.title"
        color="brand-text"
      />
    </v-list>
  </v-navigation-drawer>
</template>

<style scoped>
.shell-title {
  margin: 0;
  font-size: 1.25rem;
}

.shell-label {
  font-size: 0.625rem;
  letter-spacing: 0.04em;
}
</style>
