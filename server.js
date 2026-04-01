const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// Frontend ko Backend se connect karne ki permission
app.use(cors());

app.get('/api/check-result', async (req, res) => {
    const { rollcode, rollnumber } = req.query;

    if (!rollcode || !rollnumber) {
        return res.status(400).json({ success: false, message: "Roll Code aur Roll Number zaroori hai." });
    }

    try {
        console.log(`API Call: Roll Code ${rollcode}, Roll No ${rollnumber}...`);
        
        // Bihar Board ki Asli API Link
        const targetUrl = `https://api.matricbiharboard.com/result?roll_code=${rollcode}&roll_no=${rollnumber}`;
        
        const response = await axios.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json',
                'Connection': 'keep-alive'
            }
        });

        const boardData = response.data;

        // Agar details galat hon ya data na aaye
        if (!boardData || boardData.length === 0 || boardData.error) {
            return res.json({ success: false, message: "Details galat hain ya result abhi update nahi hua." });
        }

        // Direct JSON data frontend ko bhejna
        res.json({
            success: true,
            message: "Result fetched successfully!",
            data: boardData
        });

    } catch (error) {
        console.error("API Error:", error.message);
        res.status(500).json({ success: false, message: "Board Server Down hai. Kripya thodi der baad try karein." });
    }
});

app.listen(PORT, () => {
    console.log(`✅ SD Cafe Server is running on port ${PORT}`);
});