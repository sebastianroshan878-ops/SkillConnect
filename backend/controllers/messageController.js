const Message = require('../models/Message');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');

// @desc    Get conversation messages for a specific booking
// @route   GET /api/messages/:bookingId
// @access  Private (Customer or Provider involved in the booking)
exports.getMessages = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const currentUserId = req.user._id;

    if (!bookingId || bookingId === 'undefined') {
      return res.status(400).json({ success: false, message: 'Valid booking ID is required.' });
    }

    // Check authorization for booking
    const booking = await Booking.findById(bookingId)
      .populate('customer', 'name avatar role phone privacySettings')
      .populate('provider', 'name avatar role phone privacySettings');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isCustomer = String(booking.customer._id || booking.customer) === String(currentUserId);
    const isProvider = String(booking.provider._id || booking.provider) === String(currentUserId);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view messages for this booking.'
      });
    }

    const isChatActive = true; // Always allow communication for real marketplace transparency

    const messages = await Message.find({ booking: bookingId })
      .populate('sender', 'name avatar role')
      .populate('recipient', 'name avatar role')
      .sort({ createdAt: 1 });

    // Mark unread messages destined for current user as read
    await Message.updateMany(
      { booking: bookingId, recipient: currentUserId, read: false },
      { read: true }
    );

    res.status(200).json({
      success: true,
      booking: {
        id: booking._id,
        bookingNumber: booking.bookingNumber,
        serviceTitle: booking.serviceTitle,
        status: booking.status,
        totalAmount: booking.totalAmount,
        providerAmount: booking.providerAmount,
        platformFee: booking.platformFee,
        isChatActive,
        otherUser: isCustomer ? booking.provider : booking.customer
      },
      isChatActive,
      messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get direct message thread between current user and a specific partner (Pre-booking or Direct)
// @route   GET /api/messages/thread/:partnerId
// @access  Private
exports.getThreadMessages = async (req, res, next) => {
  try {
    const { partnerId } = req.params;
    const currentUserId = req.user._id;

    const partner = await User.findById(partnerId).select('name avatar role phone privacySettings status isBanned');
    if (!partner) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Fetch all messages exchanged between current user and partner
    const messages = await Message.find({
      $or: [
        { sender: currentUserId, recipient: partnerId },
        { sender: partnerId, recipient: currentUserId }
      ]
    })
      .populate('sender', 'name avatar role')
      .populate('recipient', 'name avatar role')
      .sort({ createdAt: 1 });

    // Mark unread messages sent by partner as read
    await Message.updateMany(
      { sender: partnerId, recipient: currentUserId, read: false },
      { read: true }
    );

    // Check for any active booking between these two users
    const activeBooking = await Booking.findOne({
      $or: [
        { customer: currentUserId, provider: partnerId },
        { customer: partnerId, provider: currentUserId }
      ]
    }).sort({ createdAt: -1 });

    // Determine phone visibility
    const canCall = Boolean(partner.privacySettings?.showPhoneToClients);

    res.status(200).json({
      success: true,
      partner: {
        _id: partner._id,
        name: partner.name,
        avatar: partner.avatar,
        role: partner.role,
        canCall,
        phone: canCall ? partner.phone : null
      },
      activeBooking: activeBooking
        ? {
            id: activeBooking._id,
            bookingNumber: activeBooking.bookingNumber,
            serviceTitle: activeBooking.serviceTitle,
            status: activeBooking.status,
            totalAmount: activeBooking.totalAmount
          }
        : null,
      messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a message or quotation (Supports Direct Contact BEFORE booking & Booking-linked)
// @route   POST /api/messages
// @access  Private
exports.sendMessage = async (req, res, next) => {
  try {
    const { bookingId, recipientId, quotation, attachments } = req.body;
    let content = (req.body.content || '').trim();
    const senderId = req.user._id;

    let targetRecipientId = recipientId;
    let verifiedBooking = null;

    if (bookingId) {
      verifiedBooking = await Booking.findById(bookingId);
      if (verifiedBooking) {
        const isCustomer = String(verifiedBooking.customer) === String(senderId);
        const isProvider = String(verifiedBooking.provider) === String(senderId);
        if (isCustomer) targetRecipientId = verifiedBooking.provider;
        else if (isProvider) targetRecipientId = verifiedBooking.customer;
      }
    }

    if (!targetRecipientId) {
      return res.status(400).json({
        success: false,
        message: 'A valid recipient or booking reference is required to send a message.'
      });
    }

    const recipientUser = await User.findById(targetRecipientId);
    if (!recipientUser) {
      return res.status(404).json({ success: false, message: 'Recipient not found.' });
    }

    // Format attachments & Audio voice notes
    let parsedAttachments = [];
    let audioUrl = '';
    let audioDuration = Number(req.body.audioDuration) || 0;
    let messageType = req.body.messageType || 'text';

    if (req.files && Array.isArray(req.files)) {
      req.files.forEach((f) => {
        const isAudio = f.fieldname === 'audio' || (f.mimetype && (f.mimetype.startsWith('audio/') || f.mimetype.includes('webm')));
        if (isAudio) {
          audioUrl = `/uploads/${f.filename}`;
          messageType = 'audio';
        } else {
          parsedAttachments.push({
            url: `/uploads/${f.filename}`,
            filename: f.originalname || 'attachment',
            fileType: f.mimetype.startsWith('image/') ? 'image' : 'document'
          });
        }
      });
    } else if (Array.isArray(attachments)) {
      parsedAttachments = attachments;
    }

    if (!content) {
      if (audioUrl) {
        content = '🎤 Voice Message';
      } else if (parsedAttachments.length > 0) {
        content = '📷 Attachment';
      } else {
        return res.status(400).json({ success: false, message: 'Message content or audio is required.' });
      }
    }

    // Format quotation if provided by a service provider
    let quotationData = null;
    if (quotation && typeof quotation === 'object' && req.user.role === 'provider') {
      const visit = Number(quotation.visitCharge) || 0;
      const labour = Number(quotation.labourCost) || 0;
      const material = Number(quotation.materialCost) || 0;
      const total = Number(quotation.totalAmount) || (visit + labour + material);

      quotationData = {
        visitCharge: visit,
        labourCost: labour,
        materialCost: material,
        totalAmount: total,
        notes: quotation.notes || '',
        status: 'pending'
      };
    }

    const message = await Message.create({
      sender: senderId,
      recipient: targetRecipientId,
      booking: verifiedBooking ? verifiedBooking._id : null,
      content,
      messageType,
      audioUrl,
      audioDuration,
      quotation: quotationData || undefined,
      attachments: parsedAttachments
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name avatar role')
      .populate('recipient', 'name avatar role');

    // Notify recipient
    await Notification.create({
      recipient: targetRecipientId,
      title: `New message from ${req.user.name}`,
      message: content.length > 80 ? `${content.substring(0, 80)}...` : content,
      type: 'chat',
      link: req.user.role === 'customer' ? '/provider/messages' : '/customer/messages'
    });

    res.status(201).json({
      success: true,
      message: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Respond to Quotation (Accept or Reject)
// @route   PATCH /api/messages/:messageId/quotation
// @access  Private
exports.respondQuotation = async (req, res, next) => {
  try {
    const { status } = req.body;
    const { messageId } = req.params;
    const userId = req.user._id;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either accepted or rejected.'
      });
    }

    const message = await Message.findById(messageId);
    if (!message || !message.quotation || !message.quotation.totalAmount) {
      return res.status(404).json({
        success: false,
        message: 'Quotation message not found.'
      });
    }

    if (String(message.recipient) !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only the recipient of the quotation can respond to it.'
      });
    }

    message.quotation.status = status;
    message.quotation.respondedAt = new Date();
    await message.save();

    if (status === 'accepted' && message.booking) {
      await Booking.findByIdAndUpdate(message.booking, {
        totalAmount: message.quotation.totalAmount,
        notes: `Agreed Quotation: ₹${message.quotation.totalAmount} (Visit: ₹${message.quotation.visitCharge}, Labor: ₹${message.quotation.labourCost}, Material: ₹${message.quotation.materialCost})`
      });
    }

    await Notification.create({
      recipient: message.sender,
      title: `Quotation ${status === 'accepted' ? 'Accepted' : 'Declined'}`,
      message: `${req.user.name} has ${status} your price quotation of ₹${message.quotation.totalAmount}.`,
      type: 'booking',
      link: '/provider/messages'
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name avatar role')
      .populate('recipient', 'name avatar role');

    res.status(200).json({
      success: true,
      message: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's all active conversation threads (both pre-booking inquiries and booking chats)
// @route   GET /api/messages/threads
// @access  Private
exports.getMessageThreads = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Find all distinct partners the user has chatted with
    const directMessages = await Message.find({
      $or: [{ sender: userId }, { recipient: userId }]
    }).sort({ createdAt: -1 });

    const partnerIds = new Set();
    directMessages.forEach((m) => {
      const pId = String(m.sender) === String(userId) ? String(m.recipient) : String(m.sender);
      partnerIds.add(pId);
    });

    // 2. Also include users from active bookings
    const bookings = await Booking.find({
      $or: [{ customer: userId }, { provider: userId }]
    });
    bookings.forEach((b) => {
      const pId = String(b.customer) === String(userId) ? String(b.provider) : String(b.customer);
      partnerIds.add(pId);
    });

    // 3. Build rich thread summary for each conversation partner
    const threads = await Promise.all(
      Array.from(partnerIds).map(async (pId) => {
        const partner = await User.findById(pId).select('name avatar role phone privacySettings');
        if (!partner) return null;

        const lastMsg = await Message.findOne({
          $or: [
            { sender: userId, recipient: pId },
            { sender: pId, recipient: userId }
          ]
        }).sort({ createdAt: -1 });

        const unreadCount = await Message.countDocuments({
          sender: pId,
          recipient: userId,
          read: false
        });

        const latestBooking = await Booking.findOne({
          $or: [
            { customer: userId, provider: pId },
            { customer: pId, provider: userId }
          ]
        }).sort({ createdAt: -1 });

        return {
          partnerId: partner._id,
          otherUser: partner,
          lastMessage: lastMsg ? lastMsg.content : (latestBooking ? `Booking #${latestBooking.bookingNumber} (${latestBooking.serviceTitle})` : 'New inquiry conversation'),
          lastMessageAt: lastMsg ? lastMsg.createdAt : (latestBooking ? latestBooking.createdAt : new Date()),
          unreadCount,
          isChatActive: true,
          bookingId: latestBooking ? latestBooking._id : null,
          bookingNumber: latestBooking ? latestBooking.bookingNumber : null,
          serviceTitle: latestBooking ? latestBooking.serviceTitle : 'General Inquiry'
        };
      })
    );

    const cleanThreads = threads.filter(Boolean).sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

    res.status(200).json({
      success: true,
      threads: cleanThreads
    });
  } catch (error) {
    next(error);
  }
};
