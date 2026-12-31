import { createRouter, createWebHistory } from 'vue-router'
import Beranda from '@/views/Beranda.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'beranda', component: Beranda },
    {
      path: '/partai/:id',
      name: 'partai',
      component: () => import('@/views/HalamanPartai.vue'),
      props: true,
    },
    { path: '/:lain(.*)*', redirect: '/' },
  ],
})

export default router
