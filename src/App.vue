<script setup lang="ts">
// Rahmen der App. Die Seiten kommen über den Router (<RouterView />) hinein.
import { RouterView } from 'vue-router'
</script>

<template>
  <v-app>
    <v-main>
      <div class="page">
        <RouterView />
      </div>
    </v-main>
  </v-app>
</template>
