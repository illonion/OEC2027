/**
 * Get Cookie
 * @param {string} cname Cookie Name
 * @returns {string} cookie value
 */
export function getCookie(cname) {
    const name = cname + "="
    const ca = document.cookie.split(';')
    for(let i = 0; i < ca.length; i++) {
        let c = ca[i]
        while (c.charAt(0) === ' ') c = c.substring(1)
        if (c.indexOf(name) === 0) return c.substring(name.length, c.length);
    }
    return "";
}

/**
 * Generate length display based on the number of total seconds
 * @param {number} seconds 
 * @returns {string} `HH:MM format`
 */
export function setLengthDisplay(seconds) {
    const minuteCount = Math.floor(seconds / 60)
    const secondCount = seconds % 60

    return `${minuteCount.toString().padStart(2, "0")}:${secondCount.toString().padStart(2, "0")}`
}

/**
 * Capitalise the first letter
 * @param {string} text 
 * @returns {string} string
 */
export const capitalise = text => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()

/**
 * Delay the rest of the function by a certain amount of time
 * @param {number} time 
 * @returns 
 */
export const delay = async time => new Promise(resolve => setTimeout(resolve, time))

/**
 * Generate mod details
 * @param {number} cs 
 * @param {number} ar 
 * @param {number} od 
 * @param {number} hp 
 * @param {number} bpm 
 * @param {number} len 
 * @param {string} mod 
 * @returns {{cs, ar, opd, hp, bpm, len, mod}}
 */
export function getModDetails(cs, ar, od, hp, bpm, len, mod) {
    const cap = value => Math.min(Math.round(value * 10) / 10, 10)

    if (mod.includes("HR")) {
        cs = cap(Number(cs) * 1.3)
        ar = cap(Number(ar) * 1.4)
        od = cap(Number(od) * 1.4)
        hp = cap(Number(hp) * 1.4)
    }
    if (mod.includes("DT")) {
        if (ar > 5) ar = Math.round((((1200 - (( 1200 - (ar - 5) * 150) * 2 / 3)) / 150) + 5) * 10) / 10
        else ar = Math.round((1800 - ((1800 - ar * 120) * 2 / 3)) / 120 * 10) / 10
        od = Math.round((79.5 - (( 79.5 - 6 * od) * 2 / 3)) / 6 * 10) / 10
        bpm = Math.round(bpm * 1.5)
        len = Math.round(len / 1.5)
    }

    return { cs, ar, od, hp, bpm, len, mod }
}

/**
 * Get flag path
 * @param {string} countryCode - ISO3166Alpha2
 * @returns {string} - Flag path
 */
export function getFlagPath(countryCode) {
    return `../_shared/assets/flags/${countryCode}.png`
}

/**
 * Sums each team's scores
 * On FM maps, EZ scores are multiplied by the map's EZMultiplier (a tournament rule, not a bug)
 * @param {Array<Object>} clients - data.tourney.clients
 * @param {Object|undefined} mappoolBeatmap - The current mappool entry, if any
 * @returns {{left: number, right: number}}
 */
export function calculateTeamScores(clients, mappoolBeatmap) {
    const scores = { left: 0, right: 0 }
    const applyEZHDMultiplier = (mappoolBeatmap?.mod === "FM" || mappoolBeatmap?.mod === "TB") && mappoolBeatmap.EZHDMultiplier
    const applyEZMultiplier = (mappoolBeatmap?.mod === "FM" || mappoolBeatmap?.mod === "TB") && mappoolBeatmap.EZMultiplier

    for (const client of clients) {
        let score = client.play.score
        
        if (applyEZHDMultiplier && client.play.mods.name.includes("EZ") && client.play.mods.name.includes("HD")) {
            score *= mappoolBeatmap.EZHDMultiplier
        } else if (applyEZMultiplier && client.play.mods.name.includes("EZ")) {
            score *= mappoolBeatmap.EZMultiplier
        }

        if (client.team === "left") scores.left += score
        else scores.right += score
    }

    return scores
}