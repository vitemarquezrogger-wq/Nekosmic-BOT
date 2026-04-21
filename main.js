const { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('./lib/simple')
const { Boom } = require('@hapi/boom')
const pino = require('pino')
const fs = require('fs')
const qrcode = require('qrcode-terminal')

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./NeKosmicSession')
    const { version } = await fetchLatestBaileysVersion()
    
    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: true,
        usePairingCode: false,
        auth: state,
        browser: ['NeKosmic-Bot', 'Chrome', '1.0.0']
    })

    // ESTO MANTIENE EL BOT VIVO
    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update

        if (qr) {
    console.log('======== ESCANEA EL QR BRO ========')
    qrcode.generate(qr, {small: true})
   }

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode!== DisconnectReason.loggedOut
            console.log('Conexion cerrada. Reconectando:', shouldReconnect)
            if (shouldReconnect) {
                startBot()
            }
        } else if (connection === 'open') {
            console.log('Conexion abierta ✅')
            console.log('Bot encendido')
        }
    })

    sock.ev.on('creds.update', saveCreds)

    // ESTO HACE QUE RESPONDA MENSAJES SIN CRASHEAR
    sock.ev.on('messages.upsert', async (m) => {
        try {
            const msg = m.messages[0]
            if (!msg.message || msg.key.fromMe || msg.key.remoteJid === 'status@broadcast') return
            
            const body = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
            const from = msg.key.remoteJid
            
            // Solo chats privados y grupos
            if (from.endsWith('@s.whatsapp.net') || from.endsWith('@g.us')) {
                
                if (body === '!ping') {
                    await sock.sendMessage(from, { text: 'Pong 🏓' })
                }
                
                if (body === '!menu') {
                    await sock.sendMessage(from, { text: 'Menu NeKosmic Bot ✅\n\nBot funcionando después de 24 horas' })
                }
            }
        } catch (err) {
            console.log('Error al responder mensaje:', err.message)
        }
    })
}

startBot()