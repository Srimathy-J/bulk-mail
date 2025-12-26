require('dotenv').config(); // 1. Load environment variables first
const express = require('express');
const cors = require('cors');
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");

const app = express();

app.use(cors());
app.use(express.json());

// 2. Use process.env for your MongoDB Connection String
mongoose.connect(process.env.MONGO_URL)
    .then(() => {
        console.log("Connected to DB");
        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
    })
    .catch((err) => console.log("Failed to connect:", err));

// Schema 1: Credentials for Nodemailer
const credential = mongoose.model("credential", new mongoose.Schema({
    user: String,
    pass: String
}), "bulkmail");

// Schema 2: Email Sent History
const History = mongoose.model("History", new mongoose.Schema({
    subject: String,
    message: String,
    recipientCount: Number,
    sentAt: { type: Date, default: Date.now }
}), "history");

app.get("/history", function (req, res) {
    History.find().sort({ sentAt: -1 })
        .then(data => res.send(data))
        .catch(err => res.status(500).send(err));
});

app.post("/sendemail", function (req, res) {
    const { msg, submsg, emailList } = req.body;

    // 3. Note: You are currently fetching credentials from DB. 
    // If you use Step 3's .env for email, replace 'data[0].user' with 'process.env.EMAIL_USER'
    credential.find().then(function (data) {
        if (!data || data.length === 0) {
            return res.status(500).send("Database configuration missing.");
        }

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: data[0].user, // or process.env.EMAIL_USER
                pass: data[0].pass, // or process.env.EMAIL_PASS
            },
        });

        async function sendAll() {
            try {
                for (let i = 0; i < emailList.length; i++) {
                    await transporter.sendMail({
                        from: data[0].user,
                        to: emailList[i],
                        subject: submsg,
                        text: msg
                    });
                }

                const newHistory = new History({
                    subject: submsg,
                    message: msg,
                    recipientCount: emailList.length
                });
                await newHistory.save();

                res.send(true);
            } catch (error) {
                console.log("Nodemailer Error: ", error);
                res.send(false);
            }
        }
        sendAll();

    }).catch(err => res.status(500).send(false));
});