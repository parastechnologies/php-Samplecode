const service = require("../services/mysql.services");


const userOnline = async (socket, io, token, socketID) => 
{
    try 
    {
        data = await service.userOnline(token,socketID);
    } 
    catch (e) 
    {
        data = e.message;
    }
    return data;
};

const connectedRoomID = async (socket, io, token) => 
{
    try 
    { 
        data = await service.connectedRoomID(token);
    } 
    catch (e) 
    {
        data = e.message;
    }
    return data;
};

const userOfflineStatus = async (socket, io, token, socketID) => 
{
    try 
    {
        data = await service.userOfflineStatus(token,socketID);
    } 
    catch (e) 
    {
        data = e.message;
    }
    return data;
};


const joinRoom = async (socket, io, request) =>
{
    try
    {
         
        data = await service.createJoinRoomService(request);
       
        socket.join(request.roomID.toString());
    }
    catch(e)
    {
        data = e.message
    }
    io.to(socket.id).emit("joinRoom",  data);
}

const leaveRoom = async (socket, io, request) =>
{
    try
    {
        socket.leave(request.roomID);
        data = await service.leaveRoom(request);
        console.log(request.roomID, "RoomID Leave");
    }
    catch(e)
    {
        data = e.message
        console.log(data, "RoomID Leave error")
    }
    
}

const sendMessage = async (socket, io, request) =>
{
    try
    {
    
         const OnlineUserCount= await service.checkUserRoom(request);
         console.log(OnlineUserCount.count);
         if(OnlineUserCount.count==2)
         {
            request['status']=1;
            const addMessage= await service.saveMessage(request); 
            const msg_id=addMessage.msgID;
          
            const MessageDetails= await service.getSingleMsg(msg_id); 
            io.to(request.roomID.toString()).emit('sendMessage', MessageDetails);
         }
         else
         {
            const getSocketsID= await service.getSocketID(request.source_user_id);   
          
            request['status']=0;
            const addMessage= await service.saveMessage(request);
            const msg_id=addMessage.msgID;
            const MessageDetails= await service.getSingleMsg(msg_id); 
            io.to(getSocketsID.socketID.toString()).emit('sendMessage', MessageDetails);
         }
       
        //socket.join(request.roomID);
    }
    catch(e)
    {
        data = e.message
    }
   // io.to(socket.id).emit("joinRoom",  data);
}

const readMsgStatus = async (socket, io, request) =>
{
    try
    {
    
        data = await service.updateReadStatus(request);
        if(data.status==200 && data.isRead==1)
        {
         const getSocketsID= await service.getSocketID(request.userID);       
        io.to(getSocketsID.socketID.toString()).emit('isRead', data);
        }
       
    }
    catch(e)
    {
        data = e.message
        console.log(data, "RoomID Leave error")
    }
    
}

const recentChat = async (socket, io, request) =>
{
    try
    {
            const recentChatData= await service.recentchatList(request); 
            io.to(socket.id).emit('RecentChats', recentChatData);

    }
    catch(e)
    {
        data = e.message
    }
  
}

const createOffer = async (socket, io, request) =>
{
    try
    {
         request['status']=0; 
         //request['message']="Offer Request";
         request['user_id']=request.source_user_id;
         const createOffer= await service.createOffers(request);
         if(createOffer.status==200 || createOffer.status=="200")
         {
         const offer_id=createOffer.offerID
         request['offerID']=offer_id;
         request['source_user_id']=request.source_user_id;
         request['target_user_id']=request.target_user_id;
         request['roomID']=request.roomID;
         
         request['MessageType']=request.bookingType; // CounterOffer , NormalOffer , Text , Image
         request['price']=request.amount;
         request['currency']=request.currency;
         
         const addMessageByOffer= await service.saveMessage(request); 
         const msg_ids=addMessageByOffer.msgID;
         const MessageOfferDetails= await service.getSingleMsg(msg_ids); 
         io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}

const acceptOffer = async (socket, io, request) =>
{
    try
    {
         request['status']=1; 
         request['cancellation_reason']=''; 
         request['cancel_by_user_id']=0; 
       
         const acceptOffer= await service.updateOffers(request);
         console.log("acceptOffer"+ JSON.stringify(acceptOffer));
         if(acceptOffer.status==200 || acceptOffer.status=="200")
         {
         const accept= await service.updateBookings(request);
         const MessageOfferDetails= await service.getSingleMsgByOfferID(request.offerID); 
         io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}

const rejectOffer = async (socket, io, request) =>
{
    try
    {
         request['status']=2; 
         request['accept_user_id']=request['reject_user_id'];
         const rejectOffer= await service.updateOffers(request);
         if(rejectOffer.status==200 || rejectOffer.status=="200")
         {
         
         const MessageOfferDetails= await service.getSingleMsgByOfferID(request.offerID); 
         io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}

const counterOffer = async (socket, io, request) =>
{
    try
    {
         request['status']=2;  // to Reject
         const rejectOffer= await service.updateOffers(request);
         request['status']=0; 
         request['message']=request.message;
         request['user_id']=request.source_user_id;
         const createOffer= await service.createOffers(request);
         if(createOffer.status==200 || createOffer.status=="200")
         {
         const offer_id=createOffer.offerID
         request['offerID']=offer_id;
         request['source_user_id']=request.source_user_id;
         request['target_user_id']=request.target_user_id;
         request['roomID']=request.roomID;
         
         request['MessageType']='CounterOffer'; // CounterOffer , NormalOffer , Text , Image
         request['price']=request.amount;
         request['currency']=request.currency;
         
         const addMessageByOffer= await service.saveMessage(request); 
         const msg_ids=addMessageByOffer.msgID;
         const MessageOfferDetails= await service.getSingleMsg(msg_ids); 
         io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}
const startRide = async (socket, io, request) =>
{
    try
    {
         request['status']=5; 
        
         
         const startBooking= await service.startEndRides(request);
         
         if(startBooking.status==200 || startBooking.status=="200")
         {
         
         //io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}
const endRide = async (socket, io, request) =>
{
    try
    {
         request['status']=3; 
        
         
         const EndBooking= await service.startEndRides(request);
         
         if(EndBooking.status==200 || EndBooking.status=="200")
         {
         
         //io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}


const cancelBooking = async (socket, io, request) =>
{
    try
    {
         request['status']=4; 
        
         
         const cancelBookings= await service.updateBookings(request);
         
         request['accept_user_id']=request['cancel_by_user_id'];
         const rejectOffers= await service.updateOffers(request);
         if(cancelBookings.status==200 || cancelBookings.status=="200")
         {
         
         const MessageOfferDetails= await service.getSingleMsgByOfferID(request.offerID); 
         io.to(request.roomID.toString()).emit('sendMessage', MessageOfferDetails);
         }
       
       
    }
    catch(e)
    {
        data = e.message
    }
   
}

const ClearChatData = async (socket, io, request) =>
{
    try
    {
       
        data = await service.clearChat(request);
        
    }
    catch(e)
    {
        data = e.message
       
    }
    console.log(data);
}

const blockedUser = async (socket, io, request) =>
{
    try
    {
       
        data = await service.blockUser(request);
        if(data.status==200 || data.status=="200")
         {
             console.log('blocked');
           const Blocked={ "blockedUserID": request.blockedUserID,"blockedByUserID":request.blockedByUserID};
           io.to(request.roomID.toString()).emit('blockUser', Blocked);
         }
        
    }
    catch(e)
    {
        data = e.message
       
    }
    console.log(data);
}

const UnblockedUser = async (socket, io, request) =>
{
    try
    {
       
        data = await service.unblockUser(request);
        if(data.status==200 || data.status=="200")
         {
           const UnBlocked={ "UnblockedUserID": request.blockedUserID,"UnblockedByUserID":request.blockedByUserID};
           io.to(request.roomID.toString()).emit('UnblockUser', UnBlocked);
         }
        
    }
    catch(e)
    {
        data = e.message
       
    }
    console.log(data);
}

const reportUser = async (socket, io, request) =>
{
    try
    {
       
        data = await service.reportUser(request);
        
    }
    catch(e)
    {
        data = e.message
       
    }
    console.log(data);
}
module.exports = {
    connectedRoomID,userOnline,userOfflineStatus,joinRoom,leaveRoom,sendMessage,recentChat,createOffer,acceptOffer,rejectOffer,readMsgStatus,ClearChatData
    ,blockedUser,UnblockedUser,reportUser,cancelBooking,startRide,endRide,counterOffer
};
