require("dotenv").config({path:".env"});

/** @description - This is the config object which will contain the environment variables */

const config = {
    baseUrl: process.env.BASE_URL || "",
    userBaseUrl: process.env.USER_IMAGE_BASE_URL,
    chatBaseUrl: process.env.CHAT_IMAGE_BASE_URL,
    carBaseUrl: process.env.CAR_IMAGE_BASE_URL,
    spareBaseUrl: process.env.SPARE_IMAGE_BASE_URL,
    env: process.env.NODE_ENV,
    port: process.env.PORT || 8080,
    socketPort: process.env.SOCKET_PORT,
    socketUrl: process.env.SOCKET_URL,
    serverUrl: `${process.env.SERVER_URL}`,
};
console.log("Config Loaded: ", config);
module.exports = config;
