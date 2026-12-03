const Message = require('../models/Message');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const { persistFileToMongo } = require('../utils/fileStorageHelper');

// @desc    Get conversation messages for a specific booking (supports incremental ?after=ISO)
// @route   GET /api/messages/:bookingId
// @access  Private (Customer or Provider involved in the booking)
exports.getMessages = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const { after, limit = 100 } = req.query;
    const currentUserId = req.user._id;

    if (!bookingId || bookingId === 'undefined') {
      return res.status(400).json({ success: false, message: 'Valid booking ID is required.' });
    }

    const booking = await Booking.findById(bookingId)
      .populate('customer', 'name avatar role phone privacySettings')
      .populate('provider', 'name avatar role phone privacySettings')
      .lean();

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

    const msgFilter = { booking: bookingId };
    if (after) {
      const afterDate = new Date(after);
      if (!isNaN(afterDate.getTime())) {
        msgFilter.createdAt = { $gt: afterDate };
      }
    }

    const [messages] = await Promise.all([
      Message.find(msgFilter)
        .populate('sender', 'name avatar role')
        .populate('recipient', 'name avatar role')
        .sort({ createdAt: 1 })
        .limit(Math.min(Number(limit) || 100, 200))
        .lean(),
      Message.updateMany(
        { booking: bookingId, recipient: currentUserId, read: false },
        { read: true }
      )
    ]);

    res.status(200).json({
      success: true,
      incremental: Boolean(after),
      booking: {
        id: booking._id,
        bookingNumber: booking.bookingNumber,
        serviceTitle: booking.serviceTitle,
        status: booking.status,
        totalAmount: booking.totalAmount,
        providerAmount: booking.providerAmount,
        platformFee: booking.platformFee,
        isChatActive: true,
        otherUser: isCustomer ? booking.provider : booking.customer
      },
      isChatActive: true,
      messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get direct message thread between current user and a specific partner (supports ?after=ISO)
// @route   GET /api/messages/thread/:partnerId
// @access  Private
exports.getThreadMessages = async (req, res, next) => {
  try {
    const { partnerId } = req.params;
    const { after, limit = 100 } = req.query;
    const currentUserId = req.user._id;

    const msgFilter = {
      $or: [
        { sender: currentUserId, recipient: partnerId },
        { sender: partnerId, recipient: currentUserId }
      ]
    };
    if (after) {
      const afterDate = new Date(after);
      if (!isNaN(afterDate.getTime())) {
        msgFilter.createdAt = { $gt: afterDate };
      }
    }

    const [partner, messages, activeBooking] = await Promise.all([
      User.findById(partnerId).select('name avatar role phone privacySettings status isBanned').lean(),
      Message.find(msgFilter)
        .populate('sender', 'name avatar role')
        .populate('recipient', 'name avatar role')
        .sort({ createdAt: 1 })
        .limit(Math.min(Number(limit) || 100, 200))
        .lean(),
      Booking.findOne({
        $or: [
          { customer: currentUserId, provider: partnerId },
          { customer: partnerId, provider: currentUserId }
        ]
      })
        .sort({ createdAt: -1 })
        .lean(),
      Message.updateMany(
        { sender: partnerId, recipient: currentUserId, read: false },
        { read: true }
      )
    ]);

    if (!partner) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const canCall = Boolean(partner.privacySettings?.showPhoneToClients);

    res.status(200).json({
      success: true,
      incremental: Boolean(after),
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
      await Promise.all(
        req.files.map((f) => persistFileToMongo({ file: f, owner: senderId, category: 'chat_media', isPrivate: false }))
      );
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

// @desc    Get user's all active conversation threads (optimized single-pass batched query)
// @route   GET /api/messages/threads
// @access  Private
exports.getMessageThreads = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const userIdStr = String(userId);

    const [recentMessages, userBookings] = await Promise.all([
      Message.find({ $or: [{ sender: userId }, { recipient: userId }] })
        .select('sender recipient content createdAt read')
        .sort({ createdAt: -1 })
        .limit(500)
        .lean(),
      Booking.find({ $or: [{ customer: userId }, { provider: userId }] })
        .select('customer provider bookingNumber serviceTitle status createdAt')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()
    ]);

    const lastMsgMap = new Map();
    const unreadMap = new Map();
    const latestBookingMap = new Map();
    const partnerIds = new Set();

    for (const m of recentMessages) {
      const sId = String(m.sender);
      const rId = String(m.recipient);
      const pId = sId === userIdStr ? rId : sId;
      partnerIds.add(pId);
      if (!lastMsgMap.has(pId)) {
        lastMsgMap.set(pId, m);
      }
      if (rId === userIdStr && !m.read) {
        unreadMap.set(pId, (unreadMap.get(pId) || 0) + 1);
      }
    }

    for (const b of userBookings) {
      const cId = String(b.customer);
      const pId = cId === userIdStr ? String(b.provider) : cId;
      partnerIds.add(pId);
      if (!latestBookingMap.has(pId)) {
        latestBookingMap.set(pId, b);
      }
    }

    const partnerList = Array.from(partnerIds);
    const partners = partnerList.length
      ? await User.find({ _id: { $in: partnerList } })
          .select('name avatar role phone privacySettings')
          .lean()
      : [];

    const threads = partners
      .map((partner) => {
        const pId = String(partner._id);
        const lastMsg = lastMsgMap.get(pId);
        const latestBooking = latestBookingMap.get(pId);
        return {
          partnerId: partner._id,
          otherUser: partner,
          lastMessage: lastMsg
            ? lastMsg.content
            : latestBooking
            ? `Booking #${latestBooking.bookingNumber} (${latestBooking.serviceTitle})`
            : 'New inquiry conversation',
          lastMessageAt: lastMsg ? lastMsg.createdAt : latestBooking ? latestBooking.createdAt : new Date(),
          unreadCount: unreadMap.get(pId) || 0,
          isChatActive: true,
          bookingId: latestBooking ? latestBooking._id : null,
          bookingNumber: latestBooking ? latestBooking.bookingNumber : null,
          serviceTitle: latestBooking ? latestBooking.serviceTitle : 'General Inquiry'
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

    res.status(200).json({
      success: true,
      threads
    });
  } catch (error) {
    next(error);
  }
};
