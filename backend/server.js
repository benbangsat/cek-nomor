const express = require('express');
const cors = require('cors');
const { phone } = require('phone');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
const PORT = process.env.PORT || 9696;

// Enable CORS with specific options
app.use(cors({
  origin: 'http://localhost:6969',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Handle preflight requests
app.options('*', cors());

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize WhatsApp client
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

let isClientReady = false;

// Handle QR code generation
client.on('qr', (qr) => {
  console.log('Scan the QR code below to authenticate with WhatsApp Web:');
  qrcode.generate(qr, { small: true });
});

// Handle client ready
client.on('ready', () => {
  console.log('WhatsApp client is ready!');
  isClientReady = true;
});

// Handle authentication failure
client.on('auth_failure', (msg) => {
  console.error('Authentication failure:', msg);
  isClientReady = false;
});

// Handle disconnection
client.on('disconnected', (reason) => {
  console.log('Client was logged out:', reason);
  isClientReady = false;
});

// Initialize WhatsApp client
client.initialize().catch(err => {
  console.error('Failed to initialize WhatsApp client:', err);
});

// Increase payload size limit
const MAX_PAYLOAD_SIZE = '50mb';

// Configure CORS
const corsOptions = {
  origin: ['http://localhost:3001', 'http://localhost:3002'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200 // Some legacy browsers choke on 204
};

// Handle preflight requests
app.options('*', cors(corsOptions));

// Middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: MAX_PAYLOAD_SIZE, extended: true }));
app.use(express.urlencoded({ limit: MAX_PAYLOAD_SIZE, extended: true }));

// Log requests for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Check if a number is registered on WhatsApp
const checkWhatsAppNumber = async (phoneNumber) => {
    try {
        // Basic cleanup and validation
        const cleanNumber = (phoneNumber || '').toString().trim();
        
        if (!cleanNumber) {
            return {
                originalNumber: phoneNumber,
                valid: false,
                isWhatsApp: false,
                message: '❌ Masukkan nomor telepon',
                error: 'Nomor tidak boleh kosong'
            };
        }

        // Remove all non-digit characters except leading +
        const digitsOnly = cleanNumber.replace(/[^0-9+]/g, '');
        
        // Check if the number is in a valid format
        if (!/^(\+?62|0?)[0-9]{8,15}$/.test(digitsOnly)) {
            return {
                originalNumber: phoneNumber,
                valid: false,
                isWhatsApp: false,
                message: '❌ Format nomor tidak valid',
                error: 'Format nomor tidak sesuai. Gunakan format: 08..., 812..., +628..., atau 628...'
            };
        }
        
        // Convert to international format
        let formattedNumber;
        if (digitsOnly.startsWith('0')) {
            // Format: 08123456 → +628123456
            formattedNumber = '+62' + digitsOnly.substring(1);
        } else if (digitsOnly.startsWith('62')) {
            // Format: 628123456 → +628123456
            formattedNumber = '+' + digitsOnly;
        } else if (digitsOnly.startsWith('+62')) {
            // Format: +628123456 → +628123456
            formattedNumber = digitsOnly;
        } else if (/^[1-9]/.test(digitsOnly)) {
            // Format: 8123456 (no prefix) → +628123456
            formattedNumber = '+62' + digitsOnly;
        } else {
            return {
                originalNumber: phoneNumber,
                valid: false,
                isWhatsApp: false,
                message: '❌ Format nomor tidak didukung',
                error: 'Gunakan format: 08..., 812..., +628..., atau 628...'
            };
        }
        
        // Additional validation for number length
        if (formattedNumber.length < 12 || formattedNumber.length > 16) {
            return {
                originalNumber: phoneNumber,
                valid: false,
                isWhatsApp: false,
                message: '❌ Panjang nomor tidak valid',
                error: 'Nomor harus memiliki 10-13 digit setelah kode negara'
            };
        }
        
        // Prepare the WhatsApp ID
        const numberId = formattedNumber.replace('+', '') + '@c.us';
        
        // Double check client is ready
        if (!isClientReady) {
            return {
                originalNumber: phoneNumber,
                valid: false,
                isWhatsApp: false,
                message: '❌ WhatsApp client belum siap',
                error: 'WhatsApp client not ready'
            };
        }
        
        // Check if the number is registered on WhatsApp
        console.log(`Checking WhatsApp registration for: ${numberId}`);
        const isRegistered = await client.isRegisteredUser(numberId);
        
        return {
            originalNumber: phoneNumber,
            valid: isRegistered,  // Only true if actually registered on WhatsApp
            isWhatsApp: isRegistered,
            message: isRegistered ? '✅ Nomor terdaftar di WhatsApp' : '❌ Nomor tidak terdaftar di WhatsApp',
            formattedNumber: formattedNumber,
            status: isRegistered ? 'registered' : 'not_registered'
        };
        
    } catch (error) {
        console.error('Error in checkWhatsAppNumber:', error);
        return {
            originalNumber: phoneNumber,
            valid: false,
            isWhatsApp: false,
            message: '❌ Gagal memeriksa nomor WhatsApp',
            error: error.message || 'Unknown error occurred'
        };
    }
};

// Validate single WhatsApp number
const validateSingleNumber = async (phoneNumber) => {
    if (!isClientReady) {
        return {
            originalNumber: phoneNumber,
            valid: false,
            isWhatsApp: false,
            message: '❌ WhatsApp client belum siap. Silakan coba lagi nanti.',
            error: 'WhatsApp client not ready'
        };
    }
    
    return await checkWhatsAppNumber(phoneNumber);
};

// Status endpoint to check if WhatsApp client is ready
app.get('/api/status', (req, res) => {
    res.json({
        ready: isClientReady,
        message: isClientReady ? 'WhatsApp client is ready' : 'WhatsApp client is not ready'
    });
});

// Single number validation endpoint
app.post('/api/validate', async (req, res) => {
    try {
        const { phoneNumber } = req.body;
        
        if (!phoneNumber) {
            return res.status(400).json({ 
                error: 'Nomor telepon diperlukan',
                message: '❌ Mohon masukkan nomor telepon yang akan divalidasi'
            });
        }

        if (!isClientReady) {
            return res.status(503).json({ 
                error: 'WhatsApp client belum siap',
                message: '❌ WhatsApp client belum siap. Silakan coba lagi dalam beberapa saat.'
            });
        }

        const result = await validateSingleNumber(phoneNumber);
        res.json(result);
        
    } catch (error) {
        console.error('Error in /api/validate:', error);
        res.status(500).json({ 
            error: 'Terjadi kesalahan',
            message: '❌ Gagal memvalidasi nomor WhatsApp',
            details: error.message 
        });
    }
});

// Bulk validation endpoint
app.post('/api/validate/bulk', async (req, res) => {
    try {
        const { phoneNumbers } = req.body;
        
        if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
            return res.status(400).json({ 
                error: 'Daftar nomor diperlukan',
                message: '❌ Mohon masukkan daftar nomor yang akan divalidasi'
            });
        }

        if (phoneNumbers.length > 100) {
            return res.status(400).json({ 
                error: 'Batas validasi terlampaui',
                message: '❌ Maksimal 100 nomor yang dapat divalidasi sekaligus' 
            });
        }

        if (!isClientReady) {
            return res.status(503).json({ 
                error: 'WhatsApp client belum siap',
                message: '❌ WhatsApp client belum siap. Silakan coba lagi dalam beberapa saat.'
            });
        }

        const results = [];
        let validCount = 0;
        let invalidCount = 0;
        let whatsappCount = 0;
        let notWhatsappCount = 0;

        // Process numbers in parallel with a small delay between batches
        const BATCH_SIZE = 5;
        const DELAY_MS = 1000; // 1 second delay between batches

        for (let i = 0; i < phoneNumbers.length; i += BATCH_SIZE) {
            const batch = phoneNumbers.slice(i, i + BATCH_SIZE);
            const batchResults = await Promise.all(
                batch.map(number => validateSingleNumber(number))
            );
            
            batchResults.forEach(result => {
                results.push(result);
                
                if (result.valid) {
                    validCount++;
                    if (result.isWhatsApp) {
                        whatsappCount++;
                    } else {
                        notWhatsappCount++;
                    }
                } else {
                    invalidCount++;
                }
            });

            // Add delay between batches to avoid rate limiting
            if (i + BATCH_SIZE < phoneNumbers.length) {
                await new Promise(resolve => setTimeout(resolve, DELAY_MS));
            }
        }

        res.json({
            results,
            total: results.length,
            valid: validCount,
            invalid: invalidCount,
            whatsapp: whatsappCount,
            notWhatsApp: notWhatsappCount,
            message: `✅ Selesai memvalidasi ${results.length} nomor`
        });

    } catch (error) {
        console.error('Bulk validation error:', error);
        res.status(500).json({ 
            error: 'Terjadi kesalahan server',
            details: error.message 
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
