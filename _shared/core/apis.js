let osuApi

/**
 * Initialise osu API
 */
export async function initialiseOsuApi() {
    const response = await fetch("../_data/osu-api.json")
    const responseJson = await response.json()
    osuApi = responseJson.api
}

/**
 * Get osu API
 */
export function getOsuApi() {
    return osuApi
}