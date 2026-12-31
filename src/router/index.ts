import { createRouter, createWebHistory } from 'vue-router'
import { adalahJenis } from '@/lib/rapor/jenis'
import Beranda from '@/views/Beranda.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'beranda', component: Beranda },
    {
      path: '/partai/:id',
      name: 'partai',
      component: () => import('@/views/HalamanPartai.vue'),
      // ?ply=51 membuka partai langsung di langkah itu (dipakai dari halaman Latihan).
      props: (r) => ({ id: r.params.id, ply: Number(r.query.ply) || undefined }),
    },
    {
      path: '/latihan',
      name: 'latihan',
      component: () => import('@/views/HalamanLatihan.vue'),
      // ?jenis=digantung hanya melatih satu jenis kesalahan (dipakai dari halaman Rapor).
      props: (r) => ({ jenis: adalahJenis(r.query.jenis) ? r.query.jenis : null }),
    },
    { path: '/rapor', name: 'rapor', component: () => import('@/views/HalamanRapor.vue') },
    { path: '/:lain(.*)*', redirect: '/' },
  ],
})

export default router
