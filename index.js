const { Client } = require('discord.js-selfbot-v13');
const { joinVoiceChannel } = require('@discordjs/voice'); // Menggunakan library khusus selfbot
require('dotenv').config();

const client = new Client({
    checkUpdate: false,
});

// Konfigurasi Utama (Ambil dari Environment Variables Railway)
const TOKEN = process.env.DISCORD_TOKEN;
const VOICE_CHANNEL_ID = process.env.VOICE_CHANNEL_ID;
const GUILD_ID = process.env.GUILD_ID;
const envBool = (v, def) => (v === undefined || v === '' ? def : v.toLowerCase() === 'true');
const SELF_MUTE = envBool(process.env.SELF_MUTE, true);  // default: true
const SELF_DEAF = envBool(process.env.SELF_DEAF, false); // default: false
const TARGET_CHANNEL_ID = process.env.TARGET_CHANNEL_ID; 
// ID Asli Jockie Music Bot (biasanya diawali 411916947773587456 atau varian premiumnya)
const JOCKIE_BOT_ID = process.env.JOCKIE_BOT_ID; 

client.on('ready', async () => {
    console.log(`Berhasil login sebagai ${client.user.tag}!`);

    
    // 1. Fitur AFK 24/7 di Voice Channel
    connectToVoice();
});

// Fungsi untuk join dan mempertahankan koneksi Voice Channel
function connectToVoice() {
    try {
        const guild = client.guilds.cache.get(GUILD_ID);
        if (!guild) return console.error("Guild (Server) tidak ditemukan!");

        const connection = joinVoiceChannel({
            channelId: VOICE_CHANNEL_ID,
            guildId: GUILD_ID,
            adapterCreator: guild.voiceAdapterCreator,
            selfMute: SELF_MUTE, // Env SELF_MUTE=true agar akun otomatis ter-mute
            selfDeaf: SELF_DEAF  // Env SELF_DEAF=true agar akun otomatis ter-deafen (menghemat bandwidth)
        });

        console.log(`Berhasil join ke Voice Channel ID: ${VOICE_CHANNEL_ID}`);

        // Proteksi jika terputus (Disconnect) agar otomatis join kembali
        connection.on('disconnected', () => {
            console.log("Koneksi terputus! Mencoba menyambung kembali dalam 5 detik...");
            setTimeout(() => connectToVoice(), 5000);
        });

    } catch (error) {
        console.error("Gagal join ke voice channel:", error);
        setTimeout(() => connectToVoice(), 10000);
    }
}

// Menjaga script tetap hidup jika ada error tidak terduga
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});


// Variabel penanda waktu untuk jeda 30 detik
let lastResponseTime = 0;
const COOLDOWN_MS = 30000; // 30 detik dalam milidetik

client.on('messageCreate', async (message) => {
    // 1. Pastikan pesan masuk di channel yang ditargetkan
    if (message.channel.id !== TARGET_CHANNEL_ID) return;

    // 2. Pastikan pengirimnya adalah bot Jockie Music
    if (message.author.id !== JOCKIE_BOT_ID) return;

    // 3. Periksa apakah pesan mengandung embed
    if (message.embeds.length === 0) return;

    // Ambil teks dari konten pesan biasa atau dari dalam deskripsi/title embed
    const contentText = message.content ? message.content.toLowerCase() : "";
    const embedTitle = message.embeds[0].title ? message.embeds[0].title.toLowerCase() : "";
    const embedDescription = message.embeds[0].description ? message.embeds[0].description.toLowerCase() : "";

    // 4. Periksa apakah ada teks "hey wake up" di pesan atau di embed
    const hasTriggerText = contentText.includes('hey wake up!') || 
                           embedTitle.includes('Are you still here?') || 
                           embedDescription.includes('This session has been active for 12 hours, are you still here? Confirm by saying `yes`');

    if (hasTriggerText) {
        const currentTime = Date.now();

        // 5. Cek apakah jeda 30 detik sudah terpenuhi
        if (currentTime - lastResponseTime >= COOLDOWN_MS) {
            // Berikan jeda variatif (1-3 detik) sebelum mengirim agar terlihat seperti manusia (mengurangi risiko ban)
            setTimeout(async () => {
                try {
                    await message.channel.send('yes');
                    console.log(`[${new Date().toLocaleTimeString()}] Berhasil merespons Jockie Music.`);
                    lastResponseTime = Date.now(); // Perbarui waktu respons terakhir
                } catch (error) {
                    console.error('Gagal mengirim pesan:', error);
                }
            }, Math.floor(Math.random() * 2000) + 1000); 
        } else {
            const timeLeft = Math.ceil((COOLDOWN_MS - (currentTime - lastResponseTime)) / 1000);
            console.log(`Trigger terdeteksi, tetapi dilewati karena cooldown tersisa ${timeLeft} detik.`);
        }
    }
});

// Login menggunakan token akun Anda
client.login(TOKEN);
