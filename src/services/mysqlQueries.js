mysql = require('mysql');


const updateUserStatusOnline = "UPDATE user SET isOnline = ? WHERE userChatToken = ?";
const checkUserSocketConnection = "SELECT * FROM usersocketconnections WHERE token = ?";
const updateUserSocketStatus = "UPDATE usersocketconnections SET status = ? ,socketID = ? WHERE token = ?";
const insertUserSocketConnection = "INSERT INTO usersocketconnections (token, socketID, status) VALUES (?, ?, ?)";
const roomIsExist = "SELECT id FROM rooms WHERE roomID = ? AND userjoinID = ?";
const joinRoomQuery = "INSERT INTO rooms (roomID, userjoinID, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)";
const updateJoinRoomQuery = "UPDATE rooms SET status = ? ,updated_at = ? WHERE roomID = ? AND userjoinID= ?";
const chatListData = `SELECT 
  chat.*,

  CASE 
    WHEN chat.MessageType = 'Image' THEN CONCAT(?, chat.message)
    ELSE chat.message
  END AS message,

  DATE_FORMAT(chat.created_at, '%Y-%m-%d %H:%i:%s') as created_at,
  DATE_FORMAT(chat.updated_at, '%Y-%m-%d %H:%i:%s') as updated_at,

  booking_offers.user_id AS offer_created_by,

  CASE 
    WHEN booking_offers.status = 1 THEN booking_offers.accept_user_id 
    ELSE NULL 
  END AS offer_accepted_by,

  CASE 
    WHEN booking_offers.status = 2 THEN booking_offers.accept_user_id 
    ELSE NULL 
  END AS offer_rejected_by,

  bookings.start_datetime,
  bookings.end_datetime,
  bookings.renter_id,
  bookings.amount as booking_amount,
  booking_offers.amount as offer_amount,

  -- Booking car image
  CONCAT(?, booking_car_image.car_image) as car_image,

  -- SaleCarOffer car details
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN sale_car.price ELSE NULL END AS sale_car_price,
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN sale_car.title ELSE NULL END AS sale_car_title,
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN car_model_list.name ELSE NULL END AS sale_car_model,
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN CONCAT(?, sale_car_image.car_image) ELSE NULL END AS sale_car_image,

  -- SparePartOffer details
  CASE WHEN chat.MessageType = 'SparePartOffer' THEN spare_parts.title ELSE NULL END AS spare_part_name,
  CASE WHEN chat.MessageType = 'SparePartOffer' THEN spare_parts.price ELSE NULL END AS spare_part_price,
  CASE WHEN chat.MessageType = 'SparePartOffer' THEN CONCAT(?, spare_part_image.image_path) ELSE NULL END AS spare_part_image

FROM 
  chat

-- Booking offer joins
LEFT JOIN booking_offers 
  ON chat.offerID = booking_offers.id

LEFT JOIN chat_delete_tb 
  ON (chat_delete_tb.deleteByID = ? AND chat_delete_tb.chatParticipantID = ?)

LEFT JOIN bookings
  ON chat.bookingID = bookings.id

-- Booking-related car and image
LEFT JOIN cars AS booking_car
  ON bookings.car_id = booking_car.id

LEFT JOIN (
  SELECT ci.*
  FROM cars_images ci
  INNER JOIN (
    SELECT car_id, MIN(id) AS min_id
    FROM cars_images
    GROUP BY car_id
  ) first_img ON ci.id = first_img.min_id
) AS booking_car_image
  ON booking_car.id = booking_car_image.car_id

-- SaleCarOffer-related car and image
LEFT JOIN cars AS sale_car
  ON chat.car_id = sale_car.id
  
LEFT JOIN static_list AS car_model_list 
  ON sale_car.model = car_model_list.id AND car_model_list.type = 'carModelList'

LEFT JOIN (
  SELECT ci.*
  FROM cars_images ci
  INNER JOIN (
    SELECT car_id, MIN(id) AS min_id
    FROM cars_images
    GROUP BY car_id
  ) first_img ON ci.id = first_img.min_id
) AS sale_car_image
  ON sale_car.id = sale_car_image.car_id

-- SparePartOffer-related spare part and image
LEFT JOIN spare_parts
  ON chat.car_id = spare_parts.id

LEFT JOIN (
  SELECT spi.*
  FROM spare_parts_images spi
  INNER JOIN (
    SELECT spare_part_id, MIN(id) AS min_id
    FROM spare_parts_images
    GROUP BY spare_part_id
  ) first_img ON spi.id = first_img.min_id
) AS spare_part_image
  ON spare_parts.id = spare_part_image.spare_part_id

WHERE 
  chat.roomID = ? 
  AND (
    chat_delete_tb.deletedDateTime IS NULL 
    OR chat.created_at > chat_delete_tb.deletedDateTime
  )

ORDER BY chat.id ASC`;
/*const chatListData = `SELECT 
  chat.*,

  CASE 
    WHEN chat.MessageType = 'Image' THEN CONCAT(?, chat.message)
    ELSE chat.message
  END AS message,

  DATE_FORMAT(chat.created_at, '%Y-%m-%d %H:%i:%s') as created_at,
  DATE_FORMAT(chat.updated_at, '%Y-%m-%d %H:%i:%s') as updated_at,

  booking_offers.user_id AS offer_created_by,

  CASE 
    WHEN booking_offers.status = 1 THEN booking_offers.accept_user_id 
    ELSE NULL 
  END AS offer_accepted_by,

  CASE 
    WHEN booking_offers.status = 2 THEN booking_offers.accept_user_id 
    ELSE NULL 
  END AS offer_rejected_by,

  bookings.start_datetime,
  bookings.end_datetime,
  bookings.amount as booking_amount,
  booking_offers.amount as offer_amount,

  -- Booking car image
  CONCAT(?, booking_car_image.car_image) as car_image,

  -- SaleCarOffer car details
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN sale_car.price ELSE NULL END AS sale_car_price,
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN sale_car.title ELSE NULL END AS sale_car_title,
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN car_model_list.name ELSE NULL END AS sale_car_model,
  CASE WHEN chat.MessageType = 'SaleCarOffer' THEN CONCAT(?, sale_car_image.car_image) ELSE NULL END AS sale_car_image

FROM 
  chat

-- Booking offer joins
LEFT JOIN booking_offers 
  ON chat.offerID = booking_offers.id

LEFT JOIN chat_delete_tb 
  ON (chat_delete_tb.deleteByID = ? AND chat_delete_tb.chatParticipantID = ?)

LEFT JOIN bookings
  ON chat.bookingID = bookings.id

-- Booking-related car and image
LEFT JOIN cars AS booking_car
  ON bookings.car_id = booking_car.id

LEFT JOIN (
  SELECT ci.*
  FROM cars_images ci
  INNER JOIN (
    SELECT car_id, MIN(id) AS min_id
    FROM cars_images
    GROUP BY car_id
  ) first_img ON ci.id = first_img.min_id
) AS booking_car_image
  ON booking_car.id = booking_car_image.car_id

-- SaleCarOffer-related car and image using chat.car_id
LEFT JOIN cars AS sale_car
  ON chat.car_id = sale_car.id
  
-- Join to get car model name
LEFT JOIN static_list AS car_model_list 
  ON sale_car.model = car_model_list.id AND car_model_list.type = 'carModelList'
LEFT JOIN (
  SELECT ci.*
  FROM cars_images ci
  INNER JOIN (
    SELECT car_id, MIN(id) AS min_id
    FROM cars_images
    GROUP BY car_id
  ) first_img ON ci.id = first_img.min_id
) AS sale_car_image
  ON sale_car.id = sale_car_image.car_id

WHERE 
  chat.roomID = ? 
  AND (
    chat_delete_tb.deletedDateTime IS NULL 
    OR chat.created_at > chat_delete_tb.deletedDateTime
  )

ORDER BY chat.id ASC`;*/
const checkUserInRoom = "SELECT id FROM rooms WHERE roomID = ? AND status = ?";
const saveMessageQuery = "INSERT INTO chat (bookingID, offerID, roomID, source_user_id, target_user_id, message, price, currency, status, MessageType, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
const getSocketIDbyUID="SELECT socketID FROM `usersocketconnections` LEFT JOIN user ON user.userChatToken=usersocketconnections.token where user.id=?";
const getmsgbyid = `SELECT chat.*,CASE 
    WHEN chat.messageType = 'Image' THEN CONCAT(?, chat.message)
    ELSE chat.message
  END AS message,DATE_FORMAT(chat.created_at, '%Y-%m-%d %H:%i:%s') as created_at,source_user.Name as senderName,target_user.Name as receiverName,booking_offers.user_id AS offer_created_by,
   CASE 
    WHEN booking_offers.status = 1 THEN booking_offers.accept_user_id 
    ELSE NULL 
  END AS offer_accepted_by,
  CASE 
    WHEN booking_offers.status = 2 THEN booking_offers.accept_user_id 
    ELSE NULL 
  END AS offer_rejected_by,bookings.start_datetime,bookings.renter_id,bookings.end_datetime,bookings.amount as booking_amount,booking_offers.amount as offer_amount,CONCAT(?, cars_images.car_image) as car_image FROM chat JOIN user AS source_user ON chat.source_user_id = source_user.id JOIN user AS target_user ON
 chat.target_user_id = target_user.id LEFT JOIN booking_offers 
  ON chat.offerID = booking_offers.id LEFT JOIN bookings
  ON chat.bookingID = bookings.id LEFT JOIN cars ON bookings.car_id=cars.id LEFT JOIN (
    SELECT ci.*
    FROM cars_images ci
    INNER JOIN (
        SELECT car_id, MIN(id) AS min_id
        FROM cars_images
        GROUP BY car_id
    ) first_img ON ci.id = first_img.min_id
) AS cars_images ON cars.id = cars_images.car_id WHERE chat.id = ?`;
 
const getrecentChatList = `SELECT main.*, 
    COUNT(CASE WHEN main.readStatus = 0 AND main.receiver_id= ? THEN 1 END) AS unread_count
    FROM (SELECT DISTINCT sender.Name as senderName, sender.id as sender_id,CONCAT(?, sender.userProfile) AS sender_profile_picture,sender.is_approved as sender_is_approved,sender.phoneNumber as senderPhoneNumber,sender.countryCode as senderCountryCode,
                receiver.Name as receiverName,receiver.is_approved as receiver_is_approved,receiver.id as receiver_id,CONCAT(?, receiver.userProfile) AS receiver_profile_picture,receiver.phoneNumber as receiverPhoneNumber,receiver.countryCode as receiverCountryCode,
                msg.message,DATE_FORMAT(msg.created_at, '%Y-%m-%d %H:%i:%s') as created_at ,msg.status as readStatus,msg.MessageType,msg.bookingID,
    			(CASE msg.source_user_id > msg.target_user_id
                WHEN true THEN CONCAT(msg.target_user_id, '|', msg.source_user_id)
                WHEN false THEN CONCAT(msg.source_user_id, '|', msg.target_user_id)
            	END) as hash
    			FROM chat msg INNER JOIN user sender ON msg.source_user_id = sender.id
                INNER JOIN user receiver ON msg.target_user_id = receiver.id
    			WHERE (msg.source_user_id=? OR msg.target_user_id=?) ORDER BY msg.created_at DESC) as main 
    			GROUP BY hash ORDER BY created_at DESC`;
    			
const updateOffer = "UPDATE booking_offers SET status = ? ,accept_user_id = ? WHERE id = ?";
const updateOfferInChatTB = "UPDATE chat SET offerStatus = ? WHERE offerID = ?";
const createOffer = "INSERT INTO booking_offers (bookingID, amount, currency, message, status, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ? ,?)";
const getmsgbyOfferID = "SELECT chat.*,DATE_FORMAT(chat.created_at, '%Y-%m-%d %H:%i:%s') as created_at,bookings.renter_id,bookings.start_datetime,bookings.end_datetime,bookings.amount as booking_amount,booking_offers.amount as offer_amount,CONCAT(?, cars_images.car_image) as car_image FROM chat LEFT JOIN booking_offers ON chat.offerID = booking_offers.id LEFT JOIN bookings ON chat.bookingID = bookings.id LEFT JOIN cars ON bookings.car_id=cars.id LEFT JOIN (SELECT ci.* FROM cars_images ci INNER JOIN (SELECT car_id, MIN(id) AS min_id FROM cars_images GROUP BY car_id) first_img ON ci.id = first_img.min_id) AS cars_images ON cars.id = cars_images.car_id WHERE chat.offerID = ?";
const readMsg = "UPDATE chat SET status = ? WHERE roomID = ? AND target_user_id = ?";
const deleteChat = "INSERT INTO chat_delete_tb (deleteByID, chatparticipantID, deletedDateTime, created_at, updated_at) VALUES (?, ?, ?, ?, ?)";
const updateDeleteChat = "UPDATE chat_delete_tb SET deletedDateTime = ? WHERE deleteByID = ? AND chatparticipantID = ?";
const checkDeleteChat = "SELECT id FROM chat_delete_tb WHERE deleteByID = ? AND chatparticipantID = ?";
const CheckBlockedUser = "SELECT id FROM block_user WHERE blockedUserID = ? AND blockedByUserID = ?";
const addBlockUserData = "INSERT INTO block_user (blockedUserID, blockedByUserID, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)";
const updateBlockStatus = "UPDATE block_user SET status = ? WHERE blockedUserID = ? AND blockedByUserID = ?";
const reportUserQuery = "INSERT INTO block_user (reportUserID, reportByUserID, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)";
const IsBlock = "SELECT id FROM block_user WHERE blockedUserID = ? AND blockedByUserID = ? AND status = ?";
const updateBooking = "UPDATE bookings SET status = ? ,cancellation_reason = ? ,cancel_by_user_id = ? WHERE id = ?";
const startEndRide = "UPDATE bookings SET status = ? WHERE id = ?";
const getUserByID = "SELECT * FROM user WHERE id = ?";
const getRenterDetailsByBookingID = "SELECT user.* FROM user LEFT JOIN bookings ON user.id=bookings.renter_id where bookings.id=?";
const getUserDetailsByOfferID = "SELECT user.*,booking_offers.bookingID,booking_offers.user_id,booking_offers.accept_user_id FROM user LEFT JOIN booking_offers ON user.id=booking_offers.user_id WHERE booking_offers.id=?";
const getBookingByOfferID = "SELECT bookings.id,bookings.user_id,bookings.renter_id FROM booking_offers LEFT JOIN bookings ON booking_offers.bookingID=bookings.id WHERE booking_offers.id=?";

/* stop group chat flow */
module.exports = {checkUserSocketConnection,updateUserSocketStatus,insertUserSocketConnection,updateUserStatusOnline,roomIsExist,joinRoomQuery,updateJoinRoomQuery,
chatListData,checkUserInRoom,saveMessageQuery,getmsgbyid,getrecentChatList,updateOffer,createOffer,updateOfferInChatTB,getmsgbyOfferID,getSocketIDbyUID,readMsg,deleteChat
,updateDeleteChat,checkDeleteChat,CheckBlockedUser,addBlockUserData,updateBlockStatus,reportUserQuery,IsBlock,updateBooking,startEndRide,getUserByID,getRenterDetailsByBookingID,getUserDetailsByOfferID,getBookingByOfferID
}

/*

owner mute / unmute

admin = mute / unmute (owner can mute/unmute admin ( if owner can mute then admin can't unmute yourself ) )

user = mute / unmute (owner can mute/unmute admin ( if owner can mute then user can't unmute yourself/ if admin can mute then user can't unmute yourself ))


*/
