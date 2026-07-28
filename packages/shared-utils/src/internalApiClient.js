const axios = require('axios')

let internalApiKey = null

function setInternalApiKey(key) {
  internalApiKey = key
}

function getInternalApiConfig() {
  if (!internalApiKey) {
    throw new Error('INTERNAL_API_KEY not configured — call setInternalApiKey() during service startup')
  }
  return { 'X-API-Key': internalApiKey }
}

async function callInternalApi(url) {
  const headers = getInternalApiConfig()
  const response = await axios.get(url, { headers, timeout: 5000 })
  return response.data
}

module.exports = { setInternalApiKey, getInternalApiConfig, callInternalApi }