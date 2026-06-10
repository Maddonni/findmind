<template>
  <RouterView />
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useAuthStore } from "./stores/auth.store";

const auth = useAuthStore();
onMounted(() => { if (auth.isLoggedIn) auth.fetchMe(); });
</script>

<style scoped></style>
