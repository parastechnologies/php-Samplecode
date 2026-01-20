const url = require('url');
const querystring = require('querystring');
//const fetch = require('node-fetch');

const { connectedRoomID,userOnline,userOfflineStatus,joinRoom,leaveRoom,sendMessage,recentChat,createOffer,readMsgStatus,acceptOffer,rejectOffer,ClearChatData,
    blockedUser,UnblockedUser,reportUser,endRide,startRide,cancelBooking,counterOffer
} 
= require("./chatController");


const service = require("../services/mysql.services");


const handleSocketEvents = (io) => 
{
    io.on('connection', async (socket) => 
    {
        var query = socket.handshake.query;
        if(query.token)
        {
            try 
            {
                let result;
                const token = query.token;
                const socketID = socket.id;
                
                console.log(socketID, "SocketID");
                console.log(token, "current user");
                
                const user = await userOnline(socket, io, token, socketID);
               
            } catch (error) {
                console.error("Error in connection process:", error);
            }
           
        }
        else
        {
            console.log("connected without token");
        }
        
         socket.on("joinRoomEvent", async (request,callback) => 
        {
            joinRoom(socket,io,request,callback);
        });
         socket.on("leaveRoomEvent", async (request,callback) => 
        {
            leaveRoom(socket,io,request,callback);
        });
        
        socket.on("sendMessageEvent", async (request,callback) => 
        {
            const joinedRooms = [...socket.rooms].filter(room => room !== socket.id);
            console.log('Custom joined rooms:', joinedRooms);
            sendMessage(socket,io,request,callback);
            
        });
        
         socket.on("readEvent", async (request,callback) => 
        {
            readMsgStatus(socket,io,request,callback);
        });
        
         socket.on("recentChatEvent", async (request,callback) => 
        {
            recentChat(socket,io,request,callback);
        });
        
          socket.on("createOfferEvent", async (request,callback) => 
        {
            createOffer(socket,io,request,callback);
        });
        
          socket.on("acceptOfferEvent", async (request,callback) => 
        {
            acceptOffer(socket,io,request,callback);
        });
        
          socket.on("rejectOfferEvent", async (request,callback) => 
        {
            rejectOffer(socket,io,request,callback);
        });
          socket.on("counterOfferEvent", async (request,callback) => 
        {
        counterOffer(socket,io,request,callback);
        });
          socket.on("startRideEvent", async (request,callback) => 
        {
            startRide(socket,io,request,callback);
        });
        
          socket.on("endRideEvent", async (request,callback) => 
        {
            endRide(socket,io,request,callback);
        });
        
          socket.on("CancelBookingEvent", async (request,callback) => 
        {
            cancelBooking(socket,io,request,callback);
        });
        
         socket.on("clearChatEvent", async (request,callback) => 
        {
            ClearChatData(socket,io,request,callback);
        });
        
         socket.on("blockUserEvent", async (request,callback) => 
        {
            blockedUser(socket,io,request,callback);
        });
        
         socket.on("unBlockUserEvent", async (request,callback) => 
        {
            UnblockedUser(socket,io,request,callback);
        });
        
          socket.on("reportUserEvent", async (request,callback) => 
        {
            reportUser(socket,io,request,callback);
        });
        /* group chat flow stop */
        socket.on('disconnect', async (reason) => {
            console.log(`Socket disconnected: ${reason}`);
            const token = socket.handshake.query.token; 
            const socketID = socket.id;
            try {
                console.log(token,"USER-DISCONNECTED");
                const user = await userOfflineStatus(socket, io, token, socketID);
                
                /*const user = await userOfflineStatus(socket, io, token);
                const connectedRoom = await connectedRoomID(socket, io, token);
                if (connectedRoom && Array.isArray(connectedRoom)) {
                    connectedRoom.forEach(room => {
                        //console.log(room.roomID, 'CONNECTED ROOMS');
                        io.to(room.roomID).emit('CloseConnectionListner', { isOnline: false, room: room.roomID });
                    });
                } else {
                    console.error("No connected rooms found or invalid format.");
                }*/
            } 
            catch (e) {
                if (e.errno !== 19) {
                    console.log(e.message, "Error");
                }
            }
        });
       
    });
}

module.exports = {
    handleSocketEvents
};