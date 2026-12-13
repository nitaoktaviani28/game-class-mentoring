// Konten bawaan (bahasa Indonesia), dibagi per sesi workshop:
//   sesi1 = Dasar     : Pengenalan Container, Pengenalan Docker, Perintah Dasar, Docker Networking, Pengenalan Docker Compose
//   sesi2 = Lanjutan  : Pengenalan Dockerfile, Docker Registry, Docker Compose
// Naikkan CONTENT_VERSION setiap kali isi di bawah diubah; syncContent() menerapkannya sekali ke database yang sudah ada.
export const CONTENT_VERSION = 7

export const TOPIC = { slug: 'docker-fundamentals', name: 'Dasar-dasar Docker', description: 'Container, image, jaringan, Dockerfile, registry, dan Compose.' }

const p = (id, term, match) => ({ id, term, match })

export const GAMES = {
  'docker-memory-match': {
    title: 'Kartu Pasangan Docker',
    description: 'Balik kartu dan cocokkan setiap istilah Docker dengan artinya. Pilih Sesi 1 atau Sesi 2.',
    config: { levels: {
      sesi1: { pairs: [
        p('a1', 'Container', 'Aplikasi terisolasi yang ringan'),
        p('a2', 'Virtual Machine', 'Komputer virtual dengan OS sendiri'),
        p('a3', 'Hypervisor', 'Pembuat & penjalan virtual machine'),
        p('a4', 'Docker Client', 'Tempat mengetik perintah docker'),
        p('a5', 'Docker Daemon', 'Pekerja yang menjalankan container'),
        p('a6', 'Docker Host', 'Berisi Docker Daemon, container, dan image'),
        p('a7', 'Image', 'Cetak biru (resep) untuk membuat container'),
        p('a8', 'Registry', 'Tempat menyimpan image'),
        p('a9', 'Ringan & cepat', 'Kelebihan container dibanding VM'),
      ] },
      sesi2: { pairs: [
        p('b1', 'FROM', 'Set the base image'),
        p('b2', 'RUN', 'Runs at build time'),
        p('b3', 'CMD', 'Runs at container start'),
        p('b4', 'COPY', 'Copy files into image'),
        p('b5', 'WORKDIR', 'Working directory'),
        p('b6', 'docker build', 'Build image from Dockerfile'),
        p('b7', 'docker tag', 'Name & version an image'),
        p('b8', 'docker push', 'Upload image to registry'),
        p('b9', 'Docker Hub', 'Public registry'),
        p('b10', 'depends_on', 'Service start order'),
        p('b11', 'Named volume', 'Persistent data'),
        p('b12', 'docker compose up', 'Start all services'),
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
    { prompt: 'Ambil image lalu jalankan', sequence: ['docker images', 'docker pull', null], answers: ['docker run'], choices: ['docker run', 'docker rmi', 'docker rm', 'docker stop'],
      explanation: 'Setelah image di-pull, jalankan dengan docker run untuk membuat container.' },
    { prompt: 'Lihat container yang sedang jalan', sequence: ['Container berjalan', null, 'Daftar container'], answers: ['docker ps'], choices: ['docker ps', 'docker images', 'docker pull', 'docker rmi'],
      explanation: 'docker ps menampilkan daftar container yang sedang berjalan.' },
    { prompt: 'Beri nama container sendiri', sequence: ['docker run', null, 'nama-container', 'nama-image'], answers: ['--name'], choices: ['--name', '-d', 'exec', 'rmi'],
      explanation: 'Opsi --name memberi nama container, mis. docker run --name=web nginx.' },
    { prompt: 'Jalankan di latar belakang', sequence: ['docker run', null, 'nama-image'], answers: ['-d'], choices: ['-d', '--name', 'rm', 'pull'],
      explanation: '-d (detach) membuat container berjalan di background sehingga terminal tetap bebas.' },
    { prompt: 'Siklus hidup container', sequence: ['docker run', 'docker stop', null, 'docker stop', 'docker rm'], answers: ['docker start'], choices: ['docker start', 'docker pull', 'docker rmi', 'docker images'],
      explanation: 'Container yang sudah dihentikan bisa dinyalakan lagi dengan docker start.' },
    { prompt: 'Bersihkan container', sequence: ['docker ps', 'docker stop', null], answers: ['docker rm'], choices: ['docker rm', 'docker rmi', 'docker pull', 'docker start'],
      explanation: 'docker rm menghapus container, dan container harus di-stop dahulu.' },
    { prompt: 'Masuk ke container yang sudah jalan', sequence: ['docker run -d', 'docker ps', null, 'docker rm'], answers: ['docker exec'], choices: ['docker exec', 'docker pull', 'docker images', 'docker rmi'],
      explanation: 'docker exec menjalankan perintah di dalam container yang sudah berjalan.' },
    { prompt: 'Bersihkan image', sequence: ['docker images', null, 'docker images'], answers: ['docker rmi'], choices: ['docker rmi', 'docker rm', 'docker stop', 'docker ps'],
      explanation: 'docker rmi menghapus image; docker rm khusus untuk container.' },
    { prompt: 'Pilih versi image tertentu', sequence: ['docker pull nginx', null, 'versi'], answers: [':tag'], choices: [':tag', '--name', '-d', 'exec'],
      explanation: 'Tambahkan tag setelah nama image, mis. docker pull nginx:1.25.' },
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

// Bingo: istilah di kartu (Inggris), petunjuk yang dibacakan instruktur (Indonesia). 20 istilah per sesi; kartu berisi 16 acak.
const b = (term, clue) => ({ term, clue })
export const BINGO = {
  sesi1: [
    b('Container', 'Proses terisolasi yang menjalankan aplikasi beserta dependensinya dari sebuah image.'),
    b('Image', 'Templat read-only yang dipakai untuk membuat container.'),
    b('Docker Engine', 'Komponen yang membuat, menjalankan, dan mengelola container di komputer host.'),
    b('Docker CLI', 'Alat baris perintah untuk berbicara dengan Docker Engine.'),
    b('Docker Hub', 'Registry publik tempat kita mengambil image seperti nginx dan mysql.'),
    b('docker pull', 'Perintah untuk mengunduh image dari registry.'),
    b('docker run', 'Perintah untuk membuat sekaligus menjalankan container dari sebuah image.'),
    b('docker ps', 'Perintah untuk melihat daftar container yang sedang berjalan.'),
    b('docker stop', 'Perintah untuk menghentikan container yang sedang berjalan.'),
    b('docker rm', 'Perintah untuk menghapus container yang sudah berhenti.'),
    b('docker logs', 'Perintah untuk melihat keluaran (log) dari sebuah container.'),
    b('docker exec', 'Perintah untuk menjalankan perintah di dalam container yang sedang berjalan.'),
    b('Bridge', 'Driver jaringan bawaan yang menghubungkan container di satu host.'),
    b('Host', 'Driver jaringan di mana container memakai jaringan milik host secara langsung.'),
    b('None', 'Driver jaringan yang mematikan semua jaringan pada container.'),
    b('Port Mapping', 'Meneruskan port host ke port container, misalnya -p 8080:80.'),
    b('docker network ls', 'Perintah untuk melihat daftar jaringan Docker.'),
    b('Compose', 'Alat untuk mendefinisikan dan menjalankan aplikasi multi-container.'),
    b('docker-compose.yml', 'File YAML yang mendeskripsikan layanan, jaringan, dan volume sebuah aplikasi.'),
    b('docker compose up', 'Perintah untuk membuat dan menjalankan semua layanan di Compose file.'),
  ],
  sesi2: [
    b('FROM', 'Instruksi Dockerfile pertama yang menentukan base image.'),
    b('RUN', 'Instruksi yang menjalankan perintah saat proses build image, misalnya memasang paket.'),
    b('CMD', 'Instruksi yang menentukan perintah bawaan saat container dimulai.'),
    b('ENTRYPOINT', 'Instruksi yang menetapkan program utama container yang selalu dijalankan.'),
    b('COPY', 'Instruksi yang menyalin file dari host ke dalam image.'),
    b('WORKDIR', 'Instruksi yang menetapkan direktori kerja di dalam image.'),
    b('EXPOSE', 'Instruksi yang mendokumentasikan port yang dipakai aplikasi di dalam container.'),
    b('ENV', 'Instruksi untuk mengatur variabel lingkungan di dalam image.'),
    b('docker build', 'Perintah untuk membuat image dari sebuah Dockerfile.'),
    b('.dockerignore', 'File yang mengecualikan berkas tertentu dari konteks build.'),
    b('Multi-stage build', 'Teknik memakai beberapa FROM agar image akhir menjadi lebih kecil.'),
    b('Layer cache', 'Mekanisme yang memakai ulang layer yang tidak berubah agar build lebih cepat.'),
    b('Registry', 'Layanan penyimpanan dan distribusi image Docker.'),
    b('docker tag', 'Perintah untuk memberi nama dan versi pada sebuah image.'),
    b('docker push', 'Perintah untuk mengunggah image ke registry.'),
    b('docker login', 'Perintah untuk masuk ke registry sebelum push atau pull dari repositori privat.'),
    b('Private registry', 'Registry milik sendiri yang hanya bisa diakses pengguna tertentu.'),
    b('depends_on', 'Kunci Compose yang mengatur urutan start antar layanan.'),
    b('Named volume', 'Volume bernama yang menyimpan data di luar siklus hidup container.'),
    b('docker compose down', 'Perintah untuk menghentikan dan menghapus layanan beserta jaringannya.'),
  ],
}
