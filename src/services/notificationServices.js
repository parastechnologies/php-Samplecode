const { JWT } = require('google-auth-library');
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const db = require("./dbService.js");

const sendFcmNotification = async (deviceToken, deviceType, title, message, type, id, booking_id, receiverId, receiverName, receiverProfilePicture ) => {
    const serviceAccount = require('../../../storage/app/public/watan-wheels-firebase-adminsdk-fbsvc-f3f7439a7a.json');
    const target = deviceToken;
    if(deviceType == 'android')
    {
        var payload = {
            message: {
                token: target,
                data: {
                    title: title,
                    body: message,
                    type: String(type),
                    id: String(id),
                    booking_id: String(booking_id),
                    receiverId: String(receiverId),
                    receiverName: String(receiverName),
                    receiverProfilePicture: String(receiverProfilePicture),
                }
            }
        };
    }
    else
    {
        var payload = {
            message: {
                token: target,
                data: {
                    title: title,
                    body: message,
                    type: String(type),
                    id: String(id),
                    booking_id: String(booking_id),
                    receiverId: String(receiverId),
                    receiverName: String(receiverName),
                    receiverProfilePicture: String(receiverProfilePicture),
                },
                notification: {
                    title: title,
                    body: message,
                    /*type: String(type),
                    id: String(id),
                    booking_id: String(booking_id),
                    receiverId: String(receiverId),
                    receiverName: String(receiverName),
                    receiverProfilePicture: String(receiverProfilePicture),*/
                },
            }
        };
    }
    
    const url = 'https://fcm.googleapis.com/v1/projects/watan-wheels/messages:send';
    const client = new JWT({
        email: serviceAccount.client_email,
        key: serviceAccount.private_key,
        scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
    });
    const accessToken = await client.authorize().then(response => response.access_token);
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });
    const result = await response.json();
    console.log('payload'+JSON.stringify(payload));
     console.log('Notify'+JSON.stringify(result));
    return result;
}

module.exports = { sendFcmNotification };
