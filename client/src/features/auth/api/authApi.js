import axios from "axios"

const http = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
})

const authPath = "/auth"
let refreshInFlight = null

const normalizeUser = (user) => {
  if (!user || typeof user !== "object") return user
  const imageUrl = typeof user.image === "string" ? user.image : user.image?.url
  return {
    ...user,
    avatar: user.avatar || imageUrl || user.googleImage || user.picture || null
  }
}

const normalizeSession = (session) => ({
  ...session,
  user: normalizeUser(session.user)
})

/**
 * Submits login credentials and returns the session data.
 * @param {{ email: string, password: string }} credentials - User credentials.
 * @returns {Promise<{ accessToken: string, user: object }>} Authenticated session.
 */
export const loginRequest = async (credentials) =>
  normalizeSession((await http.post(`${authPath}/login`, credentials)).data.data)

/**
 * Creates an account and returns its authenticated session.
 * @param {{ name: string, email: string, password: string }} details - Registration fields.
 * @returns {Promise<{ accessToken: string, user: object }>} Authenticated session.
 */
export const registerRequest = async (details) =>
  normalizeSession((await http.post(`${authPath}/register`, details)).data.data)

/**
 * Signs in (or registers) with a Google ID token from Google Identity Services.
 * The API must verify the token and respond like login does.
 * @param {string} credential - Google ID token (JWT).
 * @returns {Promise<{ accessToken: string, user: object }>} Authenticated session.
 */
export const googleRequest = async (credential) =>
  normalizeSession((await http.post(`${authPath}/google`, { credential })).data.data)

/**
 * Rotates the current refresh cookie.
 * @returns {Promise<{ accessToken: string, user: object }>} Refreshed session.
 */
export const refreshRequest = () => {
  if (!refreshInFlight) {
    refreshInFlight = http.post(`${authPath}/refresh`)
      .then((response) => normalizeSession(response.data.data))
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

/**
 * Loads the current user's public profile.
 * @param {string} accessToken - Bearer access token.
 * @returns {Promise<object>} Public user.
 */
export const meRequest = async (accessToken) =>
  normalizeUser((await http.get(`${authPath}/me`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })).data.data.user)

/**
 * Uploads a profile image and returns the updated public user.
 * @param {string} accessToken - Bearer access token.
 * @param {File} file - Image selected by the user.
 * @returns {Promise<{ user: object }>} Updated public user.
 */
export const uploadProfileImageRequest = async (accessToken, file) => {
  const formData = new FormData()
  formData.append("image", file)
  const response = await http.post(`${authPath}/uploadImage`, formData, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "multipart/form-data"
    }
  })
  return { ...response.data.data, user: normalizeUser(response.data.data.user) }
}

/**
 * Removes the uploaded profile image and returns the updated public user.
 * @param {string} accessToken - Bearer access token.
 * @returns {Promise<{ user: object }>} Updated public user.
 */
export const deleteProfileImageRequest = async (accessToken) => {
  const response = await http.delete(`${authPath}/uploadImage`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })
  return { ...response.data.data, user: normalizeUser(response.data.data.user) }
}

/**
 * Clears the server-side refresh token and browser cookie.
 * @returns {Promise<void>} Resolves when logout is complete.
 */
export const logoutRequest = async () => {
  await http.post(`${authPath}/logout`)
}

/**
 * Extracts a standard API error message for the UI.
 * @param {unknown} error - Axios or request error.
 * @returns {string} User-safe error message.
 */
export const getAuthError = (error) => {
  if (axios.isAxiosError(error)) {
    if (!error.response || error.response.status >= 500) {
      return "The server isn't responding. Refresh the page and try again."
    }
    const fieldMessage = error.response?.data?.errors?.[0]?.message
    return fieldMessage || error.response?.data?.message || "Something went wrong. Please try again."
  }
  if (error?.name === "TypeError" || /failed to fetch|network error|network request failed|load failed/i.test(error?.message || "")) {
    return "The server isn't responding. Refresh the page and try again."
  }
  return "Something went wrong. Please try again."
}
