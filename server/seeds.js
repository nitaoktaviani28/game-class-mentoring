// Konten bawaan (bahasa Indonesia). Naikkan CONTENT_VERSION setiap kali isi di bawah diubah;
// syncContent() akan menerapkannya sekali ke database yang sudah ada.
export const CONTENT_VERSION = 2

export const TOPIC = { slug: 'docker-fundamentals', name: 'Dasar-dasar Docker', description: 'Container, image, network, volume, dan Compose.' }

export const GAMES = {
  'docker-memory-match': {
    title: 'Kartu Pasangan Docker',
    description: 'Balik kartu dan cocokkan setiap istilah Docker dengan artinya.',
    config: { pairs: [
      { id: 'p1', term: 'Bridge', match: 'Jaringan' },
      { id: 'p2', term: 'Volume', match: 'Penyimpanan Permanen' },
      { id: 'p3', term: 'Image', match: 'Templat Aplikasi' },
      { id: 'p4', term: 'Container', match: 'Instans yang Berjalan' },
      { id: 'p5', term: 'Dockerfile', match: 'Instruksi Build' },
      { id: 'p6', term: 'Registry', match: 'Repositori Image' },
      { id: 'p7', term: 'Port Mapping', match: 'Akses Eksternal' },
      { id: 'p8', term: 'Docker Compose', match: 'Aplikasi Multi-container' },
    ] },
  },
  'whats-missing': { title: 'Apa yang Hilang?', description: 'Temukan istilah Docker yang hilang dari sebuah urutan.' },
  'odd-one-out': { title: 'Cari yang Beda', description: 'Pilih istilah yang tidak sejenis dengan tiga lainnya.' },
  'docker-bingo': { title: 'Bingo Docker', description: 'Tandai konsep di kartumu saat instruktur membacakan deskripsinya.' },
  'scenario-cards': { title: 'Kartu Skenario Docker', description: 'Pilih solusi Docker terbaik untuk situasi dunia nyata.' },
}

// null = istilah yang disembunyikan
export const WHATS_MISSING = [
  { prompt: 'Dari kode sumber sampai aplikasi berjalan', sequence: ['Dockerfile', null, 'Container'], answers: ['Image'], choices: ['Image', 'Volume', 'Registry', 'Network'],
    explanation: 'Dockerfile di-build menjadi image, lalu menjalankan image membuat container.' },
  { prompt: 'Siklus hidup container dasar', sequence: ['docker pull', 'docker run', null, 'docker rm'], answers: ['docker stop'], choices: ['docker stop', 'docker build', 'docker push', 'docker tag'],
    explanation: 'Container yang berjalan dihentikan dulu dengan docker stop sebelum dihapus dengan docker rm.' },
  { prompt: 'Mengirim image ke registry', sequence: ['docker build', 'docker tag', null, 'docker pull'], answers: ['docker push'], choices: ['docker push', 'docker run', 'docker stop', 'docker exec'],
    explanation: 'Setelah diberi tag, docker push mengunggah image agar orang lain bisa mengambilnya dengan docker pull.' },
  { prompt: 'Urutan Dockerfile yang umum', sequence: ['FROM', 'WORKDIR', 'COPY', null, 'EXPOSE', null], answers: ['RUN', 'CMD'], choices: ['RUN', 'CMD', 'PULL', 'MOUNT'],
    explanation: 'RUN memasang dependensi saat build; CMD menentukan perintah bawaan saat container dimulai.' },
  { prompt: 'Menjalankan aplikasi multi-container', sequence: ['docker compose up', 'docker compose ps', null, 'docker compose down'], answers: ['docker compose logs'], choices: ['docker compose logs', 'docker swarm init', 'docker volume create', 'docker network prune'],
    explanation: 'docker compose logs menampilkan keluaran layanan yang sedang berjalan sebelum kamu mematikannya.' },
  { prompt: 'Mengakses web server dari luar', sequence: ['Browser', 'Port host 8080', null, 'Nginx'], answers: ['Port container 80'], choices: ['Port container 80', 'Docker volume', 'Docker image', 'Registry'],
    explanation: 'Port mapping (-p 8080:80) meneruskan lalu lintas dari port host ke port container.' },
  { prompt: 'Men-debug container yang bermasalah', sequence: ['docker ps', null, 'docker exec'], answers: ['docker logs'], choices: ['docker logs', 'docker push', 'docker build', 'docker tag'],
    explanation: 'Periksa docker logs lebih dulu; pakai docker exec untuk masuk ke dalam container bila perlu menggali lebih jauh.' },
]
