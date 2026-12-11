// Konten bawaan (bahasa Indonesia), dibagi per sesi workshop:
//   sesi1 = Dasar     : Pengenalan Container, Pengenalan Docker, Perintah Dasar, Docker Networking, Pengenalan Docker Compose
//   sesi2 = Lanjutan  : Pengenalan Dockerfile, Docker Registry, Docker Compose
// Naikkan CONTENT_VERSION setiap kali isi di bawah diubah; syncContent() menerapkannya sekali ke database yang sudah ada.
export const CONTENT_VERSION = 3

export const TOPIC = { slug: 'docker-fundamentals', name: 'Dasar-dasar Docker', description: 'Container, image, jaringan, Dockerfile, registry, dan Compose.' }

const p = (id, term, match) => ({ id, term, match })

export const GAMES = {
  'docker-memory-match': {
    title: 'Kartu Pasangan Docker',
    description: 'Balik kartu dan cocokkan setiap istilah Docker dengan artinya. Pilih Sesi 1 atau Sesi 2.',
    config: { levels: {
      sesi1: { pairs: [
        p('a1', 'Container', 'Aplikasi terisolasi'),
        p('a2', 'Image', 'Templat read-only'),
        p('a3', 'Docker Engine', 'Mesin penjalan container'),
        p('a4', 'docker ps', 'Daftar container aktif'),
        p('a5', 'docker run', 'Buat & jalankan container'),
        p('a6', 'docker stop', 'Hentikan container'),
        p('a7', 'Bridge', 'Jaringan bawaan'),
        p('a8', 'Host', 'Pakai jaringan host'),
        p('a9', 'Port Mapping', 'Akses dari luar'),
        p('a10', 'Compose', 'Atur banyak container'),
      ] },
      sesi2: { pairs: [
        p('b1', 'FROM', 'Tentukan base image'),
        p('b2', 'RUN', 'Dijalankan saat build'),
        p('b3', 'CMD', 'Dijalankan saat container start'),
        p('b4', 'COPY', 'Salin file ke image'),
        p('b5', 'WORKDIR', 'Direktori kerja'),
        p('b6', 'docker build', 'Buat image dari Dockerfile'),
        p('b7', 'docker tag', 'Beri nama & versi image'),
        p('b8', 'docker push', 'Unggah image ke registry'),
        p('b9', 'Docker Hub', 'Registry publik'),
        p('b10', 'depends_on', 'Urutan start layanan'),
        p('b11', 'Named volume', 'Data tetap tersimpan'),
        p('b12', 'docker compose up', 'Jalankan semua layanan'),
      ] },
    } },
  },
  'whats-missing': { title: 'Apa yang Hilang?', description: 'Temukan istilah Docker yang hilang dari sebuah urutan. Pilih Sesi 1 atau Sesi 2.' },
  'odd-one-out': { title: 'Cari yang Beda', description: 'Pilih istilah yang tidak sejenis dengan tiga lainnya.' },
  'docker-bingo': { title: 'Bingo Docker', description: 'Tandai konsep di kartumu saat instruktur membacakan deskripsinya.' },
  'scenario-cards': { title: 'Kartu Skenario Docker', description: 'Pilih solusi Docker terbaik untuk situasi dunia nyata.' },
}

// null = istilah yang disembunyikan
export const WHATS_MISSING = {
  sesi1: [
    { prompt: 'Dari image ke aplikasi yang berjalan', sequence: ['Image', 'docker run', null], answers: ['Container'], choices: ['Container', 'Volume', 'Network', 'Compose'],
      explanation: 'Menjalankan sebuah image dengan docker run menghasilkan container.' },
    { prompt: 'Cara kerja Docker', sequence: ['Docker CLI', null, 'Container'], answers: ['Docker Engine'], choices: ['Docker Engine', 'Docker Hub', 'Bridge', 'Volume'],
      explanation: 'Docker CLI mengirim perintah ke Docker Engine, yang membuat dan mengelola container.' },
    { prompt: 'Siklus hidup container dasar', sequence: ['docker pull', 'docker run', null, 'docker rm'], answers: ['docker stop'], choices: ['docker stop', 'docker build', 'docker push', 'docker tag'],
      explanation: 'Container yang berjalan dihentikan dulu dengan docker stop sebelum dihapus dengan docker rm.' },
    { prompt: 'Memeriksa container yang bermasalah', sequence: ['docker ps', null, 'docker exec'], answers: ['docker logs'], choices: ['docker logs', 'docker push', 'docker build', 'docker tag'],
      explanation: 'Lihat docker logs lebih dulu; pakai docker exec untuk masuk ke dalam container bila perlu menggali lebih jauh.' },
    { prompt: 'Jenis jaringan Docker', sequence: ['Bridge', null, 'None'], answers: ['Host'], choices: ['Host', 'Volume', 'Image', 'Compose'],
      explanation: 'Driver jaringan bawaan Docker adalah bridge, host, dan none.' },
    { prompt: 'Mengakses web server dari luar', sequence: ['Browser', 'Port host 8080', null, 'Nginx'], answers: ['Port container 80'], choices: ['Port container 80', 'Docker volume', 'Docker image', 'Docker Hub'],
      explanation: 'Port mapping (-p 8080:80) meneruskan lalu lintas dari port host ke port container.' },
    { prompt: 'Dua container saling berkomunikasi', sequence: ['Container web', null, 'Container database'], answers: ['Bridge network'], choices: ['Bridge network', 'Docker image', 'Volume', 'Port host'],
      explanation: 'Container pada jaringan bridge yang sama dapat saling terhubung, bahkan lewat nama container.' },
    { prompt: 'Mengelola aplikasi dengan Compose', sequence: ['docker compose up', 'docker compose ps', null, 'docker compose down'], answers: ['docker compose logs'], choices: ['docker compose logs', 'docker swarm init', 'docker volume create', 'docker network prune'],
      explanation: 'docker compose logs menampilkan keluaran layanan yang sedang berjalan sebelum kamu mematikannya.' },
  ],
  sesi2: [
    { prompt: 'Urutan Dockerfile yang umum', sequence: ['FROM', 'WORKDIR', 'COPY', null, 'EXPOSE', null], answers: ['RUN', 'CMD'], choices: ['RUN', 'CMD', 'PULL', 'MOUNT'],
      explanation: 'RUN memasang dependensi saat build; CMD menentukan perintah bawaan saat container dimulai.' },
    { prompt: 'Memanfaatkan layer cache', sequence: ['COPY package.json', 'RUN npm install', null, 'CMD'], answers: ['COPY . .'], choices: ['COPY . .', 'FROM node', 'docker push', 'EXPOSE 3000'],
      explanation: 'Salin file dependensi lebih dulu agar layer npm install ter-cache; baru salin seluruh kode sumber.' },
    { prompt: 'Multi-stage build', sequence: ['FROM node AS build', null, 'FROM nginx', 'COPY --from=build'], answers: ['RUN npm run build'], choices: ['RUN npm run build', 'docker push', 'docker pull', 'VOLUME /data'],
      explanation: 'Stage pertama membangun aplikasi; stage kedua hanya menyalin hasil build sehingga image akhir lebih kecil.' },
    { prompt: 'Mengirim image ke registry', sequence: ['docker build', 'docker tag', null, 'docker pull'], answers: ['docker push'], choices: ['docker push', 'docker run', 'docker stop', 'docker exec'],
      explanation: 'Setelah diberi tag, docker push mengunggah image agar orang lain bisa mengambilnya dengan docker pull.' },
    { prompt: 'Memakai image dari registry pribadi', sequence: ['docker login', null, 'docker run'], answers: ['docker pull'], choices: ['docker pull', 'docker stop', 'docker rm', 'docker build'],
      explanation: 'Setelah login ke registry, image diambil dengan docker pull lalu dijalankan dengan docker run.' },
    { prompt: 'Struktur docker-compose.yml', sequence: ['services', null, 'volumes'], answers: ['networks'], choices: ['networks', 'depends_on', 'FROM', 'docker push'],
      explanation: 'Kunci tingkat atas pada Compose file adalah services, networks, dan volumes. depends_on berada di dalam sebuah service.' },
    { prompt: 'Data database tetap aman', sequence: ['Container db dihapus', null, 'Data tetap ada'], answers: ['Named volume'], choices: ['Named volume', 'Bridge network', 'Port mapping', 'CMD'],
      explanation: 'Named volume hidup terpisah dari container, sehingga data bertahan walau container dihapus dan dibuat ulang.' },
    { prompt: 'Siklus kerja Compose', sequence: ['docker compose build', 'docker compose up -d', null, 'docker compose down'], answers: ['docker compose ps'], choices: ['docker compose ps', 'docker push', 'docker tag', 'docker rm'],
      explanation: 'docker compose ps memastikan semua layanan sudah berjalan sebelum kamu mematikannya.' },
  ],
}
