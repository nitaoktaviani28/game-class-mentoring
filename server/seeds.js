// Konten bawaan (bahasa Indonesia), satu sesi saja (id internal 'sesi1').
//   Semua game: soal sama untuk semua pemain. Apa yang Hilang memakai 10 soal pertama; urutan kartu di Kartu Pasangan tetap diacak.
// Naikkan CONTENT_VERSION setiap kali isi di bawah diubah; syncContent() menerapkannya sekali ke database yang sudah ada.
export const CONTENT_VERSION = 14

export const TOPIC = { slug: 'docker-fundamentals', name: 'Dasar-dasar Docker', description: 'Container, image, jaringan, Dockerfile, registry, dan Compose.' }

const p = (id, term, match) => ({ id, term, match })

export const GAMES = {
  'docker-memory-match': {
    title: 'Kartu Pasangan Docker',
    description: 'Balik kartu dan cocokkan setiap istilah Docker dengan artinya.',
    config: { levels: {
      sesi1: { pairs: [
        p('a1', 'Container', 'Lingkungan terisolasi untuk menjalankan aplikasi agar tidak bercampur dengan aplikasi lain.'),
        p('a2', 'Virtual Machine', 'Komputer virtual yang memiliki sistem operasi sendiri.'),
        p('a3', 'Hypervisor', 'Software yang digunakan untuk membuat dan menjalankan Virtual Machine.'),
        p('a4', 'Docker Client', 'Bagian yang digunakan untuk mengetik dan mengirim perintah Docker.'),
        p('a5', 'Docker Daemon', 'Bagian Docker yang bertugas mengelola dan menjalankan Container.'),
        p('a6', 'Docker Host', 'Komputer tempat Docker berjalan, termasuk Docker Daemon, Image, dan Container.'),
        p('a7', 'Image', 'Cetakan atau resep yang digunakan sebagai dasar untuk membuat Container.'),
        p('a8', 'Registry', 'Tempat untuk menyimpan, mencari, dan mengambil Docker Image.'),
        p('a9', 'Docker Engine', 'Mesin utama Docker yang digunakan untuk membangun dan menjalankan Container.'),
        p('a10', 'Docker Hub', 'Gudang online untuk menyimpan, mencari, dan mengunduh Docker Image.'),
        p('a11', 'Ringan & cepat', 'Salah satu kelebihan Container dibandingkan Virtual Machine.'),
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
    { prompt: 'Perintah apa untuk melihat Container yang sedang berjalan?', sequence: ['docker', null], answers: ['ps'], choices: ['ps', 'images', 'pull', 'rmi'],
      explanation: 'docker ps menampilkan daftar container yang sedang berjalan.' },
    { prompt: 'Bagaimana cara memberi nama sendiri pada Container saat dijalankan?', sequence: ['docker run', null, 'web', 'nginx'], answers: ['--name'], choices: ['--name', '-d', 'exec', 'rm'],
      explanation: 'Opsi --name memberi nama pada container: docker run --name web nginx.' },
    { prompt: 'Bagaimana cara menjalankan Container di belakang layar agar terminal tetap bisa digunakan?', sequence: ['docker run', null, 'nginx'], answers: ['-d'], choices: ['-d', '--name', 'rm', 'pull'],
      explanation: '-d (detach) menjalankan container di background: docker run -d nginx.' },
    { prompt: 'Perintah apa untuk menghentikan Container bernama web?', sequence: ['docker', null, 'web'], answers: ['stop'], choices: ['stop', 'start', 'rm', 'exec'],
      explanation: 'docker stop <nama / id container> menghentikan container yang berjalan.' },
    { prompt: 'Container sudah berhenti. Perintah apa untuk menjalankannya kembali?', sequence: ['docker', null, 'web'], answers: ['start'], choices: ['start', 'run', 'stop', 'pull'],
      explanation: 'docker start <nama / id container> menyalakan lagi container yang sudah di-stop.' },
    { prompt: 'Container sudah tidak dibutuhkan. Perintah apa untuk menghapusnya?', sequence: ['docker', null, 'web'], answers: ['rm'], choices: ['rm', 'rmi', 'stop', 'ps'],
      explanation: 'docker rm menghapus container (pastikan sudah di-stop). Untuk menghapus image, pakai docker rmi.' },
    { prompt: 'Bagaimana cara menjalankan perintah echo hello saat Container Ubuntu pertama kali dijalankan?', sequence: ['docker run', 'ubuntu', null], answers: ['echo hello'], choices: ['echo hello', 'docker exec', '--name', 'docker ps'],
      explanation: 'Command ditaruh setelah nama image: docker run <image name> <command>.' },
    { prompt: 'Bagaimana cara menjalankan perintah ls di dalam Container web yang sedang berjalan?', sequence: ['docker', null, 'web', 'ls'], answers: ['exec'], choices: ['exec', 'run', 'start', 'pull'],
      explanation: 'docker exec <container name> <command> menjalankan perintah di container yang sudah hidup.' },
    { prompt: 'Perintah apa untuk melihat semua Image yang tersimpan di komputer?', sequence: ['docker', null], answers: ['images'], choices: ['images', 'ps', 'rmi', 'pull'],
      explanation: 'docker images menampilkan semua image yang ada.' },
    { prompt: 'Image nginx sudah tidak dibutuhkan. Perintah apa untuk menghapusnya?', sequence: ['docker', null, 'nginx'], answers: ['rmi'], choices: ['rmi', 'rm', 'stop', 'images'],
      explanation: 'docker rmi <image id / name> menghapus image.' },
    { prompt: 'Bagaimana cara mengunduh Image nginx dari Docker Hub?', sequence: ['docker', null, 'nginx'], answers: ['pull'], choices: ['pull', 'push', 'run', 'images'],
      explanation: 'docker pull <image name> mengunduh image dari registry.' },
    { prompt: 'Bagaimana cara mengunduh Image nginx versi 1.25?', sequence: ['docker pull nginx', null], answers: [':1.25'], choices: [':1.25', '--name', '-d', 'exec'],
      explanation: 'Tag ditulis setelah nama image: docker pull <image name>:<tag>.' },
  ],
}

// Kartu Skenario: situasi + empat pilihan tindakan. a = jawaban benar (pilihan lain = pengecoh).
const sc = (prompt, a, wrong, explanation) => ({ prompt, answers: [a], choices: [a, ...wrong], explanation })
export const SCENARIOS = {
  sesi1: [
    sc('Aplikasi tidak bisa berjalan di komputer teman\nKamu membuat aplikasi di laptop sendiri dan aplikasi berjalan dengan baik. Namun, ketika dijalankan di laptop teman, aplikasi malah error. Apa solusi yang paling tepat?', 'Bungkus aplikasi menjadi Container agar lingkungan aplikasinya lebih konsisten.',
      ['Install ulang sistem operasi laptop teman.', 'Kirim aplikasi menggunakan file ZIP saja.', 'Pasang Virtual Machine yang besar di laptop teman.'],
      'Container membawa aplikasi beserta dependensinya dalam satu paket, jadi jalannya sama di komputer mana pun yang punya Docker.'),
    sc('Container sudah tidak digunakan\nKamu punya Container yang sudah tidak digunakan lagi. Bagaimana cara membersihkannya?', 'Hentikan Container terlebih dahulu, kemudian hapus Container tersebut.',
      ['Hapus Image saja.', 'Unduh ulang Image dari Docker Hub.', 'Hanya melihat daftar Container.'],
      'Container dihentikan dulu dengan docker stop, lalu dihapus dengan docker rm.'),
    sc('Aplikasi dan database harus saling terhubung\nKamu punya dua Container: satu untuk aplikasi web dan satu untuk database. Bagaimana caranya agar keduanya bisa saling berkomunikasi?', 'Hubungkan keduanya ke Bridge Network yang sama.',
      ['Hubungkan aplikasi ke Bridge Network, tetapi database ke None Network.', 'Hubungkan keduanya ke None Network.', 'Hapus salah satu Container.'],
      'Bridge adalah network yang menghubungkan container di satu host. Container di bridge network yang sama bisa saling terhubung, bahkan lewat nama container. Perintahnya: docker network create my-network, lalu docker run --network my-network ...'),
    sc('Container tidak boleh terhubung ke jaringan\nKamu ingin menjalankan Container tanpa koneksi ke jaringan luar maupun Container lain. Network apa yang harus digunakan?', 'Gunakan Network None.',
      ['Gunakan Bridge Network.', 'Berikan nama pada Container.', 'Hapus Image-nya.'],
      'Network none mematikan semua jaringan pada container, sehingga benar-benar terisolasi. Perintahnya: docker run --network none ...'),
    sc('Membuat Image dari aplikasi sendiri\nKamu sudah memiliki kode aplikasi dan ingin membuat Docker Image sendiri. Apa yang harus dilakukan?', 'Buat Dockerfile, kemudian jalankan Docker Build.',
      ['Unduh Image dari Registry.', 'Hentikan Container.', 'Hapus Image yang lama.'],
      'Dockerfile adalah resep untuk membuat image. Setelah ditulis, jalankan docker build.'),
    sc('Menggunakan Image dasar Node.js\nKamu ingin membuat Docker Image menggunakan Node.js sebagai dasar. Instruksi apa yang harus ditulis di dalam Dockerfile?', 'FROM node:20',
      ['CMD node', 'EXPOSE node', 'WORKDIR node'],
      'FROM menentukan image dasar dan selalu menjadi instruksi pertama di Dockerfile.'),
    sc('Memasang kebutuhan aplikasi\nAplikasi Node.js membutuhkan beberapa library tambahan. Kamu ingin memasangnya saat proses pembuatan Image. Instruksi apa yang digunakan di dalam Dockerfile?', 'Gunakan RUN untuk menjalankan perintah seperti npm install.',
      ['Gunakan CMD.', 'Gunakan EXPOSE.', 'Gunakan FROM.'],
      'RUN menjalankan perintah saat proses build image. CMD baru berjalan saat container dimulai.'),
    sc('Menjalankan banyak aplikasi sekaligus\nKamu memiliki tiga bagian aplikasi, yaitu Web, Backend/API, dan Database. Kamu ingin semuanya berjalan bersama tanpa harus menjalankan Container satu per satu. Apa solusinya?', 'Atur semuanya di file Docker Compose, lalu jalankan dengan satu perintah.',
      ['Jalankan ketiga Container satu per satu secara manual.', 'Gabungkan semua aplikasi ke dalam satu Image.', 'Hentikan semua Container.'],
      'Docker Compose mendefinisikan banyak layanan di satu file docker-compose.yml, lalu semuanya dijalankan dengan docker compose up.'),
    sc('Data database tidak boleh hilang\nKamu menyimpan data penting di database. Kamu khawatir data tersebut hilang ketika Container dihapus dan dibuat ulang. Apa solusinya?', 'Gunakan Volume untuk menyimpan data database.',
      ['Ubah perintah CMD.', 'Hapus Image database.', 'Gunakan Network None.'],
      'Volume hidup terpisah dari container, jadi data tetap ada walau container dihapus dan dibuat ulang.'),
    sc('Menghentikan semua layanan Docker Compose\nKamu sudah selesai menggunakan aplikasi yang dijalankan melalui Docker Compose. Bagaimana cara menghentikan semua layanan sekaligus?', 'Jalankan docker compose down.',
      ['Hapus Image satu per satu.', 'Matikan komputer.', 'Jalankan docker compose up lagi.'],
      'docker compose down menghentikan dan menghapus semua layanan beserta jaringannya sekaligus.'),
  ],
}

// Bingo: istilah di kartu (Inggris), petunjuk yang dibacakan instruktur (Indonesia). 20 istilah per sesi; kartu berisi 16 acak.
const b = (term, clue) => ({ term, clue })
export const BINGO = {
  sesi1: [
    b('Dockerfile', 'File teks yang berisi langkah-langkah atau resep untuk membuat Docker Image.'),
    b('FROM', 'Instruksi di dalam Dockerfile untuk menentukan Image dasar yang digunakan sebagai fondasi pembuatan Image baru.'),
    b('WORKDIR', 'Instruksi di dalam Dockerfile untuk menentukan folder kerja tempat perintah berikutnya dijalankan.'),
    b('COPY', 'Instruksi di dalam Dockerfile untuk menyalin file dari komputer kita ke dalam Image.'),
    b('RUN', 'Instruksi di dalam Dockerfile untuk menjalankan perintah saat proses pembuatan Image, misalnya memasang library menggunakan npm install.'),
    b('CMD', 'Instruksi di dalam Dockerfile untuk menentukan perintah utama yang dijalankan ketika Container dimulai.'),
    b('EXPOSE', 'Instruksi di dalam Dockerfile untuk menunjukkan port yang digunakan aplikasi di dalam Container.'),
    b('docker build', 'Perintah untuk membuat Docker Image berdasarkan instruksi di dalam Dockerfile.'),
    b('docker build -t', 'Perintah untuk membuat Image sekaligus memberikan nama atau tag agar mudah dikenali.'),
    b('Image', 'Hasil yang dibuat setelah proses Docker Build selesai.'),
    b('Container', 'Lingkungan terisolasi yang dibuat ketika Docker Image dijalankan.'),
    b('docker run', 'Perintah untuk membuat dan menjalankan Container dari sebuah Image.'),
    b('Registry', 'Tempat untuk menyimpan dan mengambil Docker Image.'),
    b('Docker Hub', 'Gudang online untuk menyimpan, mencari, dan mengunduh Docker Image.'),
    b('docker pull', 'Perintah untuk mengunduh Image dari Registry.'),
    b('docker push', 'Perintah untuk mengunggah Image dari komputer kita ke Registry.'),
  ],
}
