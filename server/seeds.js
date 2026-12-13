// Konten bawaan (bahasa Indonesia), satu sesi saja (id internal 'sesi1').
//   Kartu Pasangan & Apa yang Hilang: soal diacak per pemain.  Bingo & Kartu Skenario: soal sama untuk semua pemain.
// Naikkan CONTENT_VERSION setiap kali isi di bawah diubah; syncContent() menerapkannya sekali ke database yang sudah ada.
export const CONTENT_VERSION = 13

export const TOPIC = { slug: 'docker-fundamentals', name: 'Dasar-dasar Docker', description: 'Container, image, jaringan, Dockerfile, registry, dan Compose.' }

const p = (id, term, match) => ({ id, term, match })

export const GAMES = {
  'docker-memory-match': {
    title: 'Kartu Pasangan Docker',
    description: 'Balik kartu dan cocokkan setiap istilah Docker dengan artinya.',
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
    } },
  },
  'whats-missing': { title: 'Apa yang Hilang?', description: 'Lengkapi command Docker yang hilang. Soal berbeda untuk tiap pemain.' },
  'odd-one-out': { title: 'Cari yang Beda', description: 'Pilih istilah yang tidak sejenis dengan tiga lainnya.' },
  'docker-bingo': { title: 'Bingo Docker', description: 'Tandai konsep di kartumu saat instruktur membacakan deskripsinya.' },
  'scenario-cards': { title: 'Kartu Skenario Docker', description: 'Baca sebuah situasi, lalu pilih apa yang harus dilakukan: Docker, network, Dockerfile, dan Compose.' },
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
}

// Kartu Skenario: situasi + empat pilihan tindakan. a = jawaban benar (pilihan lain = pengecoh).
const sc = (prompt, a, wrong, explanation) => ({ prompt, answers: [a], choices: [a, ...wrong], explanation })
export const SCENARIOS = {
  sesi1: [
    sc('Aplikasimu jalan di laptopmu, tapi error di laptop teman. Apa yang harus dilakukan?', 'Jadikan aplikasi itu container',
      ['Install ulang OS di laptop teman', 'Kirim aplikasinya lewat file zip', 'Pasang VM besar di laptop teman'],
      'Container membawa aplikasi beserta dependensinya dalam satu paket, jadi jalannya sama di komputer mana pun yang punya Docker.'),
    sc('Sebuah container sudah tidak dipakai dan mau dibersihkan. Apa yang harus dilakukan?', 'Hentikan container, lalu hapus',
      ['Hapus image-nya saja', 'Unduh ulang image-nya', 'Lihat daftar container saja'],
      'Container dihentikan dulu dengan docker stop, lalu dihapus dengan docker rm.'),
    sc('Container web dan container database harus saling terhubung. Apa yang harus dilakukan?', 'Taruh keduanya di bridge network yang sama, misalnya my-network',
      ['Taruh web di my-network dan database di network none', 'Taruh keduanya di network none', 'Hapus salah satu container'],
      'Bridge adalah network yang menghubungkan container di satu host. Container di bridge network yang sama bisa saling terhubung, bahkan lewat nama container. Perintahnya: docker network create my-network, lalu docker run --network my-network ...'),
    sc('Sebuah container harus terisolasi dan tidak boleh terhubung ke jaringan mana pun. Apa yang harus dilakukan?', 'Jalankan container dengan network none',
      ['Taruh container di bridge network my-network', 'Beri nama pada container', 'Hapus image-nya'],
      'Network none mematikan semua jaringan pada container, sehingga benar-benar terisolasi. Perintahnya: docker run --network none ...'),
    sc('Kamu mau membuat image dari kode aplikasimu sendiri. Apa yang harus dilakukan?', 'Tulis Dockerfile, lalu build menjadi image',
      ['Unduh image dari registry', 'Hentikan container', 'Hapus image lama'],
      'Dockerfile adalah resep untuk membuat image. Setelah ditulis, jalankan docker build.'),
    sc('Image aplikasimu harus berasal dari image dasar Node.js. Apa yang harus dilakukan?', 'Tulis FROM node di baris pertama Dockerfile',
      ['Tulis CMD node di akhir Dockerfile', 'Tulis EXPOSE node', 'Tulis WORKDIR node'],
      'FROM menentukan image dasar dan selalu menjadi instruksi pertama di Dockerfile.'),
    sc('Aplikasi perlu memasang dependensi saat image dibuat, misalnya npm install. Apa yang harus dilakukan?', 'Jalankan perintah itu di Dockerfile dengan RUN',
      ['Taruh di CMD', 'Tulis di EXPOSE', 'Taruh di FROM'],
      'RUN menjalankan perintah saat proses build image. CMD baru berjalan saat container dimulai.'),
    sc('Aplikasimu terdiri dari web, API, dan database, dan semuanya harus jalan bersamaan. Apa yang harus dilakukan?', 'Tulis semuanya di Compose file, lalu jalankan sekali',
      ['Jalankan tiga container satu per satu secara manual', 'Gabungkan semuanya dalam satu image', 'Hentikan semua container'],
      'Docker Compose mendefinisikan banyak layanan di satu file docker-compose.yml, lalu semuanya dijalankan dengan docker compose up.'),
    sc('Data database tidak boleh hilang saat container dihapus dan dibuat ulang. Apa yang harus dilakukan?', 'Simpan datanya di volume',
      ['Ubah isi CMD', 'Hapus image database', 'Pakai network none'],
      'Volume hidup terpisah dari container, jadi data tetap ada walau container dihapus dan dibuat ulang.'),
    sc('Semua layanan di Compose sudah selesai dipakai dan mau dimatikan. Apa yang harus dilakukan?', 'Matikan semuanya sekaligus dengan docker compose down',
      ['Hapus image satu per satu', 'Matikan komputer', 'Jalankan docker compose up lagi'],
      'docker compose down menghentikan dan menghapus semua layanan beserta jaringannya sekaligus.'),
  ],
}

// Bingo: istilah di kartu (Inggris), petunjuk yang dibacakan instruktur (Indonesia). 20 istilah per sesi; kartu berisi 16 acak.
const b = (term, clue) => ({ term, clue })
export const BINGO = {
  sesi1: [
    b('Dockerfile', 'File teks berisi resep langkah-langkah untuk membuat image.'),
    b('FROM', 'Baris pertama Dockerfile. Instruksi apa yang menentukan image dasar?'),
    b('WORKDIR', 'Instruksi apa yang menetapkan folder kerja di dalam image?'),
    b('COPY', 'Instruksi apa yang menyalin file dari komputer kita ke dalam image?'),
    b('RUN', 'Instruksi apa yang menjalankan perintah saat build, misalnya npm install?'),
    b('CMD', 'Instruksi apa yang menentukan perintah bawaan saat container mulai?'),
    b('EXPOSE', 'Instruksi apa yang mencatat port yang dipakai aplikasi di dalam container?'),
    b('docker build', 'Command apa yang dipakai untuk membuat image dari Dockerfile?'),
    b('docker build -t', 'Opsi build apa yang memberi nama (tag) pada image?'),
    b('Image', 'Docker build menghasilkan apa?'),
    b('Container', 'Setelah menjalankan docker run dengan sebuah image, image itu akan jadi apa?'),
    b('docker run', 'Command apa yang membuat dan menjalankan container dari sebuah image?'),
    b('Registry', 'Image diambil dari mana ketika kita menjalankan docker pull?'),
    b('Docker Hub', 'Registry publik milik Docker tempat image seperti nginx diambil.'),
    b('docker pull', 'Command apa yang mengunduh image dari registry?'),
    b('docker push', 'Command apa yang mengunggah image kita ke registry?'),
  ],
}
