<script setup lang="ts">
// Rahmen der App. Die Seiten kommen über den Router (<RouterView />) hinein.
// Geschützte Seiten bekommen zusätzlich die Navigation.
import { RouterView, useRoute } from 'vue-router'
import AppShell from '@/components/AppShell.vue'
import AppSnackbar from '@/components/AppSnackbar.vue'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const ui = useUiStore()
</script>

<template>
  <v-app>
    <AppShell v-if="route.meta.requiresAuth && !route.meta.bare" />
    <v-main>
      <div class="page">
        <v-alert v-if="ui.waking" type="info" variant="tonal" class="mb-4" role="status">
          Der Server wacht auf, einen Moment bitte.
        </v-alert>
        <RouterView />
      </div>
    </v-main>
    <AppSnackbar />
  </v-app>
</template>
