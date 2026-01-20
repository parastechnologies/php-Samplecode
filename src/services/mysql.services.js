const db = require("./dbService.js");

const {userBaseUrl,chatBaseUrl,carBaseUrl,spareBaseUrl} = require("../utility/config.js");
const {
    updateUserStatusOnline,checkUserSocketConnection,updateUserSocketStatus,insertUserSocketConnection,roomIsExist,joinRoomQuery,updateJoinRoomQuery,
    chatListData,checkUserInRoom,saveMessageQuery,getmsgbyid,getrecentChatList,createOffer,updateOffer,updateOfferInChatTB,getmsgbyOfferID,getSocketIDbyUID,readMsg,
    deleteChat,updateDeleteChat,checkDeleteChat,CheckBlockedUser,addBlockUserData,updateBlockStatus,reportUserQuery,IsBlock,updateBooking,startEndRide,getUserByID,
    getRenterDetailsByBookingID,getUserDetailsByOfferID,getBookingByOfferID
} = require("./mysqlQueries.js");
   
// const {getBookingList} = require("./bookingController.js");

const {sendFcmNotification } = require("./notificationServices.js");
/**
 * @description - get crib detail by id
 */
const { JWT } = require('google-auth-library');
const { v4: uuidv4 } = require('uuid');


const promiseReponse = async (sqlQuery, params = []) => {
    return await new Promise((resolve, reject) => {
        db.query(sqlQuery, params, function (err, result) {
            if (err) return reject(err);
            resolve(result);
        });
    });
};

const getUTCDateTime = () => {
    return new Date().toISOString().slice(0, 19).replace('T', ' '); // "YYYY-MM-DD HH:MM:SS"
};

/* Start chat flow */
const connectedRoomID = async (token) => 
{
    try
    {
        const update = await promiseReponse(updateUserStatusOnline, [1, token]);
        const connectUser = await promiseReponse(user);
        if(connectUser.length === 1 ) 
        {
            const row = JSON.parse(JSON.stringify(connectUser[0]));
            var room = await getRoomIDByUserIDQuery(row.id);
            const rooms = await promiseReponse(room);
            return rooms;
        }
    }
    catch(err)
    {
        return false;
    }
}


const userOnline= async (token,socketID) => 
{
    try
    {
        const update = await promiseReponse(updateUserStatusOnline, [1, token]);
        console.log('User status updated for token:', token);
        
        console.log("Inserting socket connection for:", token, socketID);
        
        const existing = await promiseReponse(checkUserSocketConnection, [token]);

        if (existing.length > 0) {
          
            await promiseReponse(updateUserSocketStatus, [1, socketID, token]);
           
        } else {
            
            await promiseReponse(insertUserSocketConnection, [token, socketID, 1]);
            console.log('Socket connection inserted for:', socketID);
        }
        
        console.log("baseurl"+userBaseUrl);
    }
    catch (error) 
    {
        console.error("Error to update status & add socket entry in userSocketConnection: ", error);
        throw error;
    }
    console.log("User Online");
    return "User Online.";
}


const userOfflineStatus = async (token) => 
{
    try
    {
        const update = await promiseReponse(updateUserStatusOnline, [0, token]);
        console.log('User status updated for token:', token);
   
        const existing = await promiseReponse(checkUserSocketConnection, [token]);
 console.log('check:', existing);
        if (existing.length > 0) 
        {
          
           const updateCnn= await promiseReponse(updateUserSocketStatus, [0, token]);
            console.log('update:', updateCnn);
        } 
    }
    catch (err) 
    {
         console.log(err.message ,"OFFLINE USER CHECK");
        return { "status": 400,"message": err.message };
    }
}

const createJoinRoomService = async (request) => 
{

    try 
    {
        const created_at = getUTCDateTime(); 
        
        const isRoom = await promiseReponse(roomIsExist, [request.roomID, request.userID]);
        
        if (isRoom.length > 0) 
        {
           await promiseReponse(updateJoinRoomQuery, [1, created_at, request.roomID, request.userID]); 
        }
        else
        {
           await promiseReponse(joinRoomQuery, [request.roomID, request.userID, 1, created_at, created_at]); 
        }
        
        
         const msgList=await promiseReponse(chatListData, [chatBaseUrl,carBaseUrl,carBaseUrl,spareBaseUrl,request.userID,request.otherUserID,request.roomID]); 
          console.log(msgList.length);
           console.log(JSON.stringify(msgList));
            
         if(msgList.length === 0)
        {
            return { "status": 400,"message": "Data not found" };
        }
        else
        {
             const IsMeBlockedByOtherUsers = await promiseReponse(IsBlock, [request.userID, request.otherUserID, 1]);
             const IsOtherUsersBlockedByMe = await promiseReponse(IsBlock, [request.otherUserID, request.userID, 1]);
        
             const IsMeBlockedByOtherUser = IsMeBlockedByOtherUsers.length > 0 ? 1 : 0;
             const IsOtherUserBlockedByMe = IsOtherUsersBlockedByMe.length > 0 ? 1 : 0;
                
            const finalData = {
            message: JSON.parse(JSON.stringify(msgList)),
            IsMeBlockedByOtherUser: IsMeBlockedByOtherUser,
            IsOtherUserBlockedByMe: IsOtherUserBlockedByMe
            };    
            
            return { data: finalData,"status": 200,"message": "Data Found"};    
        }
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};


const leaveRoom = async (request) => 
{

    try 
    {
        const updated_at = getUTCDateTime(); 
        const isRoom = await promiseReponse(roomIsExist, [request.roomID, request.userID]);
        
        if (isRoom.length > 0) 
        {
            // Update status = 0
            console.log("data1"+ request.roomID +"==data2"+ request.userID)
            await promiseReponse(updateJoinRoomQuery, [0, updated_at, request.roomID, request.userID]); 
            return { "status": 200,"message": "User leave the room" };
        }
        else
        {
           return { "status": 400,"message": "User not exist in room" }; 
        }
        
       
        
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const checkUserRoom = async (request) => 
{

    try 
    {
    const UserInRoom = await promiseReponse(checkUserInRoom, [request.roomID, 1]);
    return { "status": 200,"count": UserInRoom.length };
    } 
    catch (err) 
    {
       
        return { "status": 400,"message": err.message };
    }
};
const saveMessage = async (request) => 
{

    try 
    {
        const created_at = getUTCDateTime(); 
        console.log(JSON.stringify(request));
        const addMessage=await promiseReponse(saveMessageQuery, [request.bookingID, request.offerID, request.roomID, request.source_user_id, request.target_user_id, request.message, request.price, request.currency, request.status,
           request.MessageType , created_at, created_at]); 
          console.log("Save msg"+ JSON.stringify(addMessage)); 
        const insertedId = addMessage.insertId;  
        const UserDetails=await promiseReponse(getUserByID, [request.target_user_id]); 
        const SenderDetails=await promiseReponse(getUserByID, [request.source_user_id]); 
        
        const profileImage=userBaseUrl + SenderDetails[0].userProfile;
        console.log('sender'+JSON.stringify(SenderDetails));
         /* Send push notification start */
            var title = 'New Message!';
            //var message = 'Someone has sent you a message';
            var message=request.message;
            var type='Message';
          
            var deviceToken=UserDetails[0].deviceToken;
            const deviceType = UserDetails[0].deviceType;
            if (deviceToken && UserDetails[0].isNotification == 1) {
                await sendFcmNotification(deviceToken, deviceType, title, message, type, request.target_user_id, request.bookingID,SenderDetails[0].id,
                SenderDetails[0].Name,profileImage);
            
           
            } 
        /* Send push notification end */
        return { "status": 200,"msgID": insertedId };
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const updateReadStatus = async (request) => 
{
    try
    {
        const updateRead = await promiseReponse(readMsg, [1, request.roomID, request.userID]);
        if(updateRead)
        {
             return { "status": 200,"isRead": 1 };
        }
        else
        {
            return { "status": 200,"isRead": 0 };
        }
       
    }
    catch (err) 
    {
        return { "status": 400,"message": err.message };
    }
}

const getSingleMsg = async (msgID) => 
{

    try 
    {
    const msgDetails = await promiseReponse(getmsgbyid, [chatBaseUrl,carBaseUrl,msgID]);
    return { "status": 200,"data": msgDetails };
    } 
    catch (err) 
    {
       
        return { "status": 400,"message": err.message };
    }
};

const getSingleMsgByOfferID = async (offerID) => 
{

    try 
    {
    const msgDetails = await promiseReponse(getmsgbyOfferID, [carBaseUrl,offerID]);
    return { "status": 200,"data": msgDetails };
    } 
    catch (err) 
    {
       
        return { "status": 400,"message": err.message };
    }
};

const getSocketID = async (UID) => 
{

    try 
    {
    const [Details] = await promiseReponse(getSocketIDbyUID, [UID]);
    console.log("details="+JSON.stringify(Details));
    return { "status": 200,"socketID": Details.socketID };
    } 
    catch (err) 
    {
       
        return { "status": 400,"message": err.message };
    }
};

const recentchatList = async (request) => 
{
    try 
    {
         const baseurl="";
         //const getRecentChat = await promiseReponse(getrecentChatList, Array(3).fill(request.userID));
        const getRecentChat = await promiseReponse(getrecentChatList, [request.userID,userBaseUrl,userBaseUrl,request.userID,request.userID]);
        
        if(getRecentChat.length > 0 ) 
        {
            
          return { data: JSON.parse(JSON.stringify(getRecentChat)),"status": 200,"message": "Data Found"};    
        
        }
        else
        {
           return { "status": 400,"message": "Data Not Found"};  
        }
       
   
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const updateOffers = async (request) => 
{
    try
    {
        const update = await promiseReponse(updateOffer, [request.status, request.accept_user_id,request.offerID]);
        console.log('Offer status updated for token:', JSON.stringify(request));
        if(update)
        {
           const updateInChat = await promiseReponse(updateOfferInChatTB, [request.status, request.offerID]);
           
                
           if(request.status==1 || request.status=='1')
           {
               const UserDetails=await promiseReponse(getUserDetailsByOfferID, [request.offerID]); 
               const SenderDetails=await promiseReponse(getUserByID, [request.accept_user_id]); 
               var title = 'Offer Accepted!';
               var message='Offer has been accepted by '+SenderDetails[0].Name;
               var type='Accepted';  
               const profileImage=userBaseUrl + SenderDetails[0].userProfile;
                var deviceToken=UserDetails[0].deviceToken;
                const deviceType = UserDetails[0].deviceType;
                if (deviceToken && UserDetails[0].isNotification == 1) {
                    await sendFcmNotification(deviceToken, deviceType, title, message, type, request.target_user_id,UserDetails[0].bookingID,SenderDetails[0].id,SenderDetails[0].Name,profileImage);
                } 
           }
           else if(request.status==2 || request.status=='2')
           {
                const UserDetails=await promiseReponse(getUserDetailsByOfferID, [request.offerID]); 
                const SenderDetails=await promiseReponse(getUserByID, [request.accept_user_id]); 
                var title = 'Offer Rejected!';
                var message='Offer has been rejected by '+SenderDetails[0].Name;
                var type='Rejected';
                
                 var deviceToken=UserDetails[0].deviceToken;
                const deviceType = UserDetails[0].deviceType;
                const profileImage=userBaseUrl + SenderDetails[0].userProfile;
                if (deviceToken && UserDetails[0].isNotification == 1) {
                    await sendFcmNotification(deviceToken, deviceType, title, message, type, request.accept_user_id,UserDetails[0].bookingID,SenderDetails[0].id,SenderDetails[0].Name,profileImage);
                } 
           }
           else if(request.status==4 || request.status=='4')
           {
                const UserDetails=await promiseReponse(getBookingByOfferID, [request.offerID]); 
                 console.log('UserDetails'+JSON.stringify(UserDetails));
                var userID=UserDetails[0].user_id;
                var renter_id=UserDetails[0].renter_id;
                if(userID==request.cancel_by_user_id)
                {
                    var newID=renter_id;
                    var newID1=userID;
                }
                else
                {
                   var newID=userID; 
                   var newID1=renter_id;
                }
                
                
                const SenderDetails=await promiseReponse(getUserByID, [newID]); 
                 console.log('newID'+newID);
                 console.log('SenderDetails'+JSON.stringify(SenderDetails));
                 
                 
                const SenderDetails1=await promiseReponse(getUserByID, [newID1]); 
                
                var title = 'Booking cancelled';
                var message='Booking has been cancelled by '+SenderDetails1[0].Name;
                var type='Cancelled';
                const profileImage=userBaseUrl + SenderDetails1[0].userProfile;
                
                 var deviceToken=SenderDetails[0].deviceToken;
                const deviceType = SenderDetails[0].deviceType;
                if (deviceToken && SenderDetails[0].isNotification == 1) {
                    await sendFcmNotification(deviceToken, deviceType, title, message, type, newID, UserDetails[0].id, SenderDetails1[0].id, SenderDetails1[0].Name,profileImage);
                } 
           }
           else
           {
               const UserDetails=await promiseReponse(getUserDetailsByOfferID, [request.offerID]); 
               const SenderDetails=await promiseReponse(getUserByID, [request.accept_user_id]); 
                var title = 'New Message!';
                var message='New';
                var type='Message';
                
                 var deviceToken=UserDetails[0].deviceToken;
                const deviceType = UserDetails[0].deviceType;
                const profileImage=userBaseUrl + SenderDetails[0].userProfile;
                if (deviceToken && UserDetails[0].isNotification == 1) {
                    await sendFcmNotification(deviceToken, deviceType, title, message, type, request.UserDetails[0].bookingID,target_user_id,SenderDetails[0].id,SenderDetails[0].Name,profileImage);
                } 
           }
           
          
           
           return { "status": 200,"message": "Offer Updated" }; 
        }
        else
        {
           return { "status": 400,"message": "Offer Not Updated" };  
        }
   
        
    }
    catch (err) 
    {
         
        return { "status": 400,"message": err.message };
    }
}

const createOffers = async (request) => 
{
    try
    {
        const created_at = getUTCDateTime(); 
        const create = await promiseReponse(createOffer, [request.bookingID, request.amount, request.currency, request.message, request.status, request.user_id, created_at, created_at]);
        const offerId = create.insertId;  
        console.log('Offer status updated for token:', JSON.stringify(request));
        if(create)
        {
            const UserDetails=await promiseReponse(getRenterDetailsByBookingID, [request.bookingID]); 
            console.log('Users'+JSON.stringify(UserDetails));
         /* Send push notification start */
            var title = 'New Offer!';
            var message = 'You have received a new offer!';
          
            var type='Created';
            const SenderDetails=await promiseReponse(getUserByID, [request.user_id]);
            const profileImage=userBaseUrl + SenderDetails[0].userProfile;
            
            
            var deviceToken=UserDetails[0].deviceToken;
            const deviceType = UserDetails[0].deviceType;
            if (deviceToken && UserDetails[0].isNotification == 1) {
                await sendFcmNotification(deviceToken, deviceType, title, message, type, request.user_id,request.bookingID,SenderDetails[0].id,SenderDetails[0].Name,profileImage);
            } 
           return { "status": 200,"message": "Offer Created","offerID" : offerId }; 
        }
        else
        {
           return { "status": 400,"message": "Offer Not Created" };  
        }
   
        
    }
    catch (err) 
    {
        
        return { "status": 400,"message": err.message };
    }
}


const updateBookings = async (request) => 
{
    try
    {
       const values = [
    request.status,
    request.cancellation_reason,
    request.cancel_by_user_id,
    request.bookingID
];

// Print query with values substituted (just for debugging)
const debugQuery = updateBooking.replace(/\?/g, () => {
    const val = values.shift();
    return typeof val === 'string' ? `'${val}'` : val;
});

console.log("Executing SQL:", debugQuery);
        const update = await promiseReponse(updateBooking, [request.status, request.cancellation_reason, request.cancel_by_user_id, request.bookingID]);
        console.log('Shakti Offer status updated for token111:', JSON.stringify(request));
        if(update)
        {
           const updateInChat = await promiseReponse(updateOfferInChatTB, [request.status, request.offerID]);
           return { "status": 200,"message": "Booking Updated" }; 
        }
        else
        {
           return { "status": 400,"message": "Booking Not Updated" };  
        }
   
        
    }
    catch (err) 
    {
         
        return { "status": 400,"message": err.message };
    }
}

const startEndRides = async (request) => 
{
    try
    {
        const update = await promiseReponse(startEndRide, [request.status, request.bookingID]);
        console.log('Offer status updated for token:', JSON.stringify(request));
        if(update)
        {
           return { "status": 200,"message": "Booking Updated" }; 
        }
        else
        {
           return { "status": 400,"message": "Booking Not Updated" };  
        }
   
        
    }
    catch (err) 
    {
         
        return { "status": 400,"message": err.message };
    }
}

const clearChat = async (request) => 
{

    try 
    {
        const deletedTime = getUTCDateTime(); 
        const isDeleted = await promiseReponse(checkDeleteChat, [request.deleteByID, request.chatparticipantID]);
        
        if (isDeleted.length > 0) 
        {
            const update = await promiseReponse(updateDeleteChat, [deletedTime, request.deleteByID, request.chatparticipantID]);
           if(update)
            {
                 return { "status": 200,"message": "Chat Cleared"}; 
            }
            else
            {
               return { "status": 400,"message": "Chat not cleared"};  
            }
           
        }
        else
        {
          const create = await promiseReponse(deleteChat, [request.deleteByID, request.chatparticipantID, deletedTime, deletedTime, deletedTime]);
            if(create)
            {
                 return { "status": 200,"message": "Chat Cleared"}; 
            }
            else
            {
               return { "status": 400,"message": "Chat not cleared"};  
            }
        }
        
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const blockUser = async (request) => 
{

    try 
    {
        const deletedTime = getUTCDateTime(); 
        const isCheckBlock = await promiseReponse(CheckBlockedUser, [request.blockedUserID, request.blockedByUserID]);
        
        if (isCheckBlock.length > 0) 
        {
            const update = await promiseReponse(updateBlockStatus, [request.status, request.blockedUserID, request.blockedByUserID]);
           if(update)
            {
                 return { "status": 200,"message": "User Blocked"}; 
            }
            else
            {
               return { "status": 400,"message": "User not Blocked"};  
            }
           
        }
        else
        {
          const create = await promiseReponse(addBlockUserData, [request.blockedUserID, request.blockedByUserID, request.status, deletedTime, deletedTime]);
            if(create)
            {
                 return { "status": 200,"message": "User Blocked"}; 
            }
            else
            {
               return { "status": 400,"message": "User not Blocked"};  
            }
        }
        
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const unblockUser = async (request) => 
{

    try 
    {
        const deletedTime = getUTCDateTime(); 
        const isCheckBlock = await promiseReponse(CheckBlockedUser, [request.blockedUserID, request.blockedByUserID]);
        
        if (isCheckBlock.length > 0) 
        {
            const update = await promiseReponse(updateBlockStatus, [request.status, request.blockedUserID, request.blockedByUserID]);
           if(update)
            {
                 return { "status": 200,"message": "User UnBlocked"}; 
            }
            else
            {
               return { "status": 400,"message": "User not UnBlocked"};  
            }
           
        }
        else
        {
             return { "status": 400,"message": "User not found"}; 
            
        }
        
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const reportUser = async (request) => 
{

    try 
    {
           const deletedTime = getUTCDateTime(); 
           
            const update = await promiseReponse(reportUserQuery, [request.reportUserID, request.reportByUserID, request.status]);
           if(update)
            {
                 return { "status": 200,"message": "User reported"}; 
            }
            else
            {
               return { "status": 400,"message": "User not reported"};  
            }
        
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};

const IsBlockUser = async (request) => 
{

    try 
    {
        
        const IsMeBlockedByOtherUsers = await promiseReponse(IsBlock, [request.userID, request.otherUserID, 1]);
        const IsOtherUsersBlockedByMe = await promiseReponse(IsBlock, [request.otherUserID, request.userID, 1]);
        
        const IsMeBlockedByOtherUser = isMeBlockedByOtherUser.length > 0 ? 1 : 0;
        const IsOtherUserBlockedByMe = isOtherUserBlockedByMe.length > 0 ? 1 : 0;
        return { "status": 200, "IsMeBlockedByOtherUser": IsMeBlockedByOtherUser, "IsOtherUserBlockedByMe": IsOtherUserBlockedByMe };
       
    } catch (err) {
        console.log(err.message);
        return { "status": 400,"message": err.message };
    }
};
/* Stop chat flow */

/* stop group chat flow*/
module.exports = {
   connectedRoomID,userOnline,userOfflineStatus,createJoinRoomService,leaveRoom,checkUserRoom,saveMessage,getSingleMsg,recentchatList,updateOffers,createOffers,getSingleMsgByOfferID,
   getSocketID,updateReadStatus,clearChat,blockUser,unblockUser,reportUser,IsBlockUser,updateBookings,startEndRides
}


