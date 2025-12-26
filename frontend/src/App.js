import React, { useState } from 'react';
import * as XLSX from "xlsx";
import axios from 'axios';

function App() {
    const [msg, setmsg] = useState("");
    const [submsg, setsubmsg] = useState("");
    const [status, setstatus] = useState(false);
    const [emailList, setemailList] = useState([]);
    
    // History States
    const [historyList, setHistoryList] = useState([]);
    const [showHistory, setShowHistory] = useState(false);

    function handlemsg(evt) { setmsg(evt.target.value); }
    function handlesubmsg(evt) { setsubmsg(evt.target.value); }

    function handlefile(event) {
        const file = event.target.files[0];
        const reader = new FileReader();
        reader.readAsArrayBuffer(file);
        reader.onload = function (event) {
            const data = event.target.result;
            const workbook = XLSX.read(data, { type: "array" });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const rawEmailList = XLSX.utils.sheet_to_json(worksheet, { header: 'A' });
            const totalemail = rawEmailList.map(item => item.A);
            setemailList(totalemail);
        };
    }

    function send() {
        if (emailList.length === 0) { alert("Please upload an Excel file."); return; }
        setstatus(true);
        axios.post("http://localhost:5000/sendemail", { msg, submsg, emailList })
            .then(res => {
                if (res.data === true) alert("Emails Sent Successfully!");
                else alert("Failed to send.");
            })
            .finally(() => setstatus(false));
    }

    // Fetch History from Backend
    function fetchHistory() {
        axios.get("http://localhost:5000/history")
            .then(res => {
                setHistoryList(res.data);
                setShowHistory(true);
            })
            .catch(() => alert("Could not fetch history"));
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-300 to-cyan-400 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-lg">
                
                {showHistory ? (
                    // HISTORY VIEW
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <h1 className="text-2xl font-bold text-gray-800">Sent History</h1>
                            <button onClick={() => setShowHistory(false)} className="text-blue-500 font-bold hover:underline">Back</button>
                        </div>
                        <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                            {historyList.length === 0 && <p className="text-gray-400 text-center">No history available.</p>}
                            {historyList.map((item, index) => (
                                <div key={index} className="p-4 border rounded-xl bg-gray-50 shadow-sm">
                                    <p className="font-bold text-blue-600">{item.subject}</p>
                                    <p className="text-sm text-gray-600 truncate mb-2">{item.message}</p>
                                    <div className="flex justify-between text-xs text-gray-400 italic">
                                        <span>Recipients: {item.recipientCount}</span>
                                        <span>{new Date(item.sentAt).toLocaleString()}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    // MAIN SEND FORM
                    <div className="space-y-6">
                        <div className="text-center mb-8">
                            <h1 className="text-3xl font-bold text-gray-800">Bulk Mail App</h1>
                            <p className="text-gray-500 text-sm">Send multiple emails with history tracking</p>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">Subject:</label>
                            <input onChange={handlesubmsg} value={submsg} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-400" />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">Email Body:</label>
                            <textarea onChange={handlemsg} value={msg} rows="4" className="w-full px-4 py-2 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-400"></textarea>
                        </div>

                        <input type="file" onChange={handlefile} className="w-full border-2 border-dashed py-4 px-3 rounded-lg" />

                        <div className="flex items-center justify-between text-sm font-semibold text-gray-600">
                            Total Emails: {emailList.length}
                        </div>

                        <div className="text-center pt-4">
                            <button onClick={send} disabled={status} className="w-full bg-gradient-to-r from-blue-500 to-emerald-400 text-white font-bold py-3 rounded-full shadow-lg hover:opacity-90 mb-4">
                                {status ? "Sending..." : "Send"}
                            </button>
                            <button onClick={fetchHistory} className="text-blue-500 text-sm font-medium hover:underline">
                                View History
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;