import { parseCSV }  from './csvParser'

async function loadCSV(fileName) {
    const res = await fetch(`/data/${fileName}`)
    const text = await res.text();
    return parseCSV(text)
}

export async function loadAllData() {
    const messages = await loadCSV("messages.csv")
    const attendance = await loadCSV("attendance.csv")
    const photos = await loadCSV("photos.csv")
    const report_template = await loadCSV("report_template.csv")
    const schedule = await loadCSV("schedule.csv")
    const transcripts = await loadCSV("transcripts.csv")
    return { messages, schedule, transcripts, report_template, photos, attendance }
}