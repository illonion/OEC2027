let allBeatmaps = []

/**
 * Loads in the beatmaps
 * @returns {object} beatmaps
 */
export async function loadBeatmaps() {
    const beatmapsResponse = await fetch("../_data/beatmaps.json")
    const beatmapsResponseJson = await beatmapsResponse.json()
    allBeatmaps = beatmapsResponseJson.beatmaps
    return beatmapsResponseJson
}

/**
 * Finds the beatmap object based on the beatmap ID
 * @param {string|number} Beatmap ID 
 * @returns {object} Returns object based on the beatmap ID
 */
export function findBeatmap(beatmapId) {
    return allBeatmaps.find(beatmap => Number(beatmap.beatmap_id) === Number(beatmapId))
}