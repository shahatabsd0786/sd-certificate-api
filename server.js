const express = require('express');
const axios = require('axios');
const cors = require('cors');
const https = require('https'); 

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const BASE_URL = "https://swcs.bihar.gov.in";

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

// ---------------------------------------------------------
// STEP 1: CAPTCHA LAANE WALA HISSA (Smart Bypass)
// ---------------------------------------------------------
app.get('/api/get-captcha', async (req, res) => {
    try {
        console.log("👉 Step 1: Main page se Visitor Pass (Session) maang rahe hain...");
        const mainPageUrl = `${BASE_URL}/RtpsReportView/certificateDownload.do`;

        const mainResponse = await axios.get(mainPageUrl, {
            httpsAgent: httpsAgent,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const cookies = mainResponse.headers['set-cookie'];
        let sessionCookie = "";
        if (cookies) {
            const jsession = cookies.find(c => c.includes('JSESSIONID'));
            if(jsession) {
                sessionCookie = jsession.split(';')[0];
            }
        }

        console.log(`✅ Session mil gaya! Ab Captcha mangwa rahe hain...`);
        const timestamp = Date.now();
        const captchaUrl = `${BASE_URL}/RtpsReportView/captcha.jpg?ts=${timestamp}`; 

        const captchaResponse = await axios.get(captchaUrl, {
            responseType: 'arraybuffer', 
            httpsAgent: httpsAgent,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
                'Referer': mainPageUrl, 
                'Cookie': sessionCookie 
            }
        });

        const base64Image = Buffer.from(captchaResponse.data, 'binary').toString('base64');
        console.log("🎉 Captcha successfully aa gaya!");

        res.json({
            success: true,
            captchaImage: `data:image/jpeg;base64,${base64Image}`,
            sessionId: sessionCookie 
        });

    } catch (error) {
        console.error("❌ Captcha Error:", error.message);
        res.status(500).json({ success: false, message: "Govt server se Captcha laane mein error." });
    }
});

// ---------------------------------------------------------
// STEP 2: DETAILS BHEJNA AUR PDF DOWNLOAD KARNA
// ---------------------------------------------------------
app.post('/api/download-cert', async (req, res) => {
    const { refNumber, appName, captchaInput, sessionId } = req.body;

    try {
        const downloadUrl = `${BASE_URL}/RtpsReportView/certificateDownload.do`;
        
        // AAPKE DHOONDHE HUE ASLI NAAM YAHAN HAIN 👇
        const formData = new URLSearchParams();
        formData.append('serviceType', 'RTPS'); 
        formData.append('appl_ref_no', refNumber); 
        formData.append('applicant_name_en', appName);
        formData.append('captcha', captchaInput);

        console.log(`👉 ${refNumber} ke liye form Submit kar rahe hain...`);

        const response = await axios.post(downloadUrl, formData.toString(), {
            responseType: 'stream', 
            httpsAgent: httpsAgent, 
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Cookie': sessionId, 
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': `${BASE_URL}/RtpsReportView/certificateDownload.do`
            }
        });

        if (response.headers['content-type'] === 'application/pdf') {
            console.log("✅ PDF mil gaya! Download shuru...");
            res.setHeader('Content-Type', 'application/pdf');
            // File ke naam mein se '/' hatakar '_' lagana taaki file save hone mein error na aaye
            res.setHeader('Content-Disposition', `attachment; filename="Certificate_${refNumber.replace(/\//g, '_')}.pdf"`);
            response.data.pipe(res);
        } else {
            res.status(400).json({ success: false, message: "Details ya Captcha galat hai!" });
        }

    } catch (error) {
        console.error("❌ Download Error:", error.message);
        res.status(500).json({ success: false, message: "Govt Server busy hai." });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Certificate Proxy Server running on port ${PORT}`);
});
