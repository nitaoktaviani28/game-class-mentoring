// Konten bawaan (bahasa Indonesia), dibagi per sesi workshop:
//   sesi1 = Dasar     : Pengenalan Container, Pengenalan Docker, Perintah Dasar, Docker Networking, Pengenalan Docker Compose
//   sesi2 = Lanjutan  : Pengenalan Dockerfile, Docker Registry, Docker Compose
// Naikkan CONTENT_VERSION setiap kali isi di bawah diubah; syncContent() menerapkannya sekali ke database yang sudah ada.
export const CONTENT_VERSION = 9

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
        p('a9', 'Docker Engine', 'Mesin utama Docker (client + daemon)'),
        p('a10', 'Docker Hub', 'Registry publik milik Docker'),
        p('a11', 'Ringan & cepat', 'Kelebihan container dibanding VM'),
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
    { prompt: 'Melihat daftar container yang berjalan', sequence: ['docker', null], answers: ['ps'], choices: ['ps', 'images', 'pull', 'rmi'],
      explanation: 'docker ps menampilkan daftar container yang sedang berjalan.' },
    { prompt: 'Menjalankan container dengan nama sendiri', sequence: ['docker run', null, '=web', 'nginx'], answers: ['--name'], choices: ['--name', '-d', 'exec', 'rm'],
      explanation: 'Opsi --name memberi nama pada container: docker run --name=<nama container> <nama image>.' },
    { prompt: 'Menjalankan container di background', sequence: ['docker run', null, 'nginx'], answers: ['-d'], choices: ['-d', '--name', 'rm', 'pull'],
      explanation: '-d (detach) menjalankan container di background: docker run -d <nama image>.' },
    { prompt: 'Menghentikan container', sequence: ['docker', null, 'web'], answers: ['stop'], choices: ['stop', 'start', 'rm', 'exec'],
      explanation: 'docker stop <nama / id container> menghentikan container yang berjalan.' },
    { prompt: 'Menjalankan lagi container yang tadi berhenti', sequence: ['docker', null, 'web'], answers: ['start'], choices: ['start', 'run', 'stop', 'pull'],
      explanation: 'docker start <nama / id container> menyalakan lagi container yang sudah di-stop.' },
    { prompt: 'Menghapus container (harus sudah di-stop)', sequence: ['docker', null, 'web'], answers: ['rm'], choices: ['rm', 'rmi', 'stop', 'ps'],
      explanation: 'docker rm menghapus container. Untuk menghapus image, pakai docker rmi.' },
    { prompt: 'Memasukkan command saat pertama kali run', sequence: ['docker run', 'ubuntu', null], answers: ['echo hello'], choices: ['echo hello', 'docker exec', '--name', 'docker ps'],
      explanation: 'Command ditaruh setelah nama image: docker run <image name> <command>.' },
    { prompt: 'Menjalankan perintah di container yang sudah berjalan', sequence: ['docker', null, 'web', 'ls'], answers: ['exec'], choices: ['exec', 'run', 'start', 'pull'],
      explanation: 'docker exec <container name> <command> menjalankan perintah di container yang sudah hidup.' },
    { prompt: 'Melihat semua image', sequence: ['docker', null], answers: ['images'], choices: ['images', 'ps', 'rmi', 'pull'],
      explanation: 'docker images menampilkan semua image yang ada.' },
    { prompt: 'Menghapus image', sequence: ['docker', null, 'nginx'], answers: ['rmi'], choices: ['rmi', 'rm', 'stop', 'images'],
      explanation: 'docker rmi <image id / name> menghapus image.' },
    { prompt: 'Mengunduh image', sequence: ['docker', null, 'nginx'], answers: ['pull'], choices: ['pull', 'push', 'run', 'images'],
      explanation: 'docker pull <image name> mengunduh image dari registry.' },
    { prompt: 'Mengunduh image dengan tag tertentu', sequence: ['docker pull nginx', null], answers: [':1.25'], choices: [':1.25', '--name', '-d', 'exec'],
      explanation: 'Tag ditulis setelah nama image: docker pull <image name>:<tag>.' },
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
