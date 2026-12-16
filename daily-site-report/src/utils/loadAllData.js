// Import CSV-to-object parser
import { parseCSV }  from './csvParser'

// Fetches a single CSV file from public/data/ and converts its text into an array of row objects
async function loadCSV(fileName) {
    // Request the static CSV file over HTTP
    const res = await fetch(`/data/${fileName}`)
    // Read response body as plain text
    const text = await res.text();
    // Parse header + rows into JS objects
    return parseCSV(text)
}

// Loads all 6 site CSV datasets sequentially (used for local checks and Firebase seeding)
export async function loadAllData() {
    // Load supervisor WhatsApp messages
    const messages = await loadCSV("messages.csv")
    // Load gate-in attendance counts per trade
    const attendance = await loadCSV("attendance.csv")
    // Load site photo metadata and dates
    const photos = await loadCSV("photos.csv")
    // Load standard daily report structure template
    const report_template = await loadCSV("report_template.csv")
    // Load planned schedule activities per trade
    const schedule = await loadCSV("schedule.csv")
    // Load voice-note transcripts
    const transcripts = await loadCSV("transcripts.csv")
    // Return all 6 datasets bundled in one object
    return { messages, schedule, transcripts, report_template, photos, attendance }
}