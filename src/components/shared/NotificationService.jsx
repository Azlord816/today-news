import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";

/**
 * Centralized Notification Service
 * Handles all in-app and email notifications across the platform
 * Uses User.filter() instead of User.list() to avoid permission errors
 */

// Core function: Notify a single user by email
export async function notifyUser(email, { type, title, message, link, metadata = {}, sendEmail = false, emailSubject = '', emailBody = '' }) {
  console.log(`📧 Notifying user: ${email}`);
  
  let inAppSuccess = false;
  let emailSuccess = false;
  
  // Try to send in-app notification (may fail due to permissions)
  try {
    const users = await base44.entities.User.filter({ email });
    
    if (!users || users.length === 0) {
      console.warn(`⚠️ User entity not found for ${email} - will try email only`);
    } else {
      const user = users[0];
      
      const notifications = Array.isArray(user.notifications) ? [...user.notifications] : [];
      const newNotification = {
        id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        title,
        message,
        link: link || createPageUrl("Dashboard"),
        created_at: new Date().toISOString(),
        read: false,
        metadata
      };
      
      notifications.unshift(newNotification);
      
      await base44.entities.User.update(user.id, {
        notifications: notifications.slice(0, 50)
      });
      
      console.log(`✅ In-app notification sent to ${email}`);
      inAppSuccess = true;
    }
  } catch (userError) {
    // Permission denied - this is expected for non-admin users
    console.warn(`⚠️ Cannot send in-app notification to ${email} (permission denied) - will send email instead`);
  }
  
  // Always try to send email if requested (emails work regardless of User entity permissions)
  if (sendEmail && emailSubject && emailBody) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "TodayNews Platform",
        to: email,
        subject: emailSubject,
        body: emailBody
      });
      console.log(`✅ Email sent to ${email}`);
      emailSuccess = true;
    } catch (emailError) {
      console.error(`❌ Email failed for ${email}:`, emailError.message);
    }
  }
  
  // Success if either notification method worked
  return inAppSuccess || emailSuccess;
}

// Notify all approved affiliates of a program
export async function notifyAffiliatesOfProgram(programId, { type, title, message, link, sendEmail = false, emailTemplate = null }) {
  console.log(`\n📢 Notifying affiliates of program: ${programId}`);
  
  try {
    const applications = await base44.entities.AffiliateApplication.list();
    const approvedAffiliates = applications.filter(
      app => app.program_id === programId && app.status === 'approved'
    );
    
    console.log(`Found ${approvedAffiliates.length} approved affiliates`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (const app of approvedAffiliates) {
      const notified = await notifyUser(app.affiliate_email, {
        type,
        title,
        message,
        link: link || createPageUrl("AffiliateDashboard"),
        metadata: { program_id: programId, affiliate_id: app.affiliate_account_id },
        sendEmail,
        emailSubject: emailTemplate?.subject || title,
        emailBody: emailTemplate?.body?.replace('{{affiliate_name}}', app.affiliate_name) || message
      });
      
      if (notified) successCount++;
      else failCount++;
    }
    
    console.log(`✅ Affiliates notified: ${successCount} success, ${failCount} failed\n`);
    return { success: successCount, failed: failCount };
  } catch (error) {
    console.error(`❌ Error notifying affiliates:`, error.message);
    return { success: 0, failed: 0 };
  }
}

// Notify seller/instructor about their item
export async function notifySeller(sellerEmail, { type, title, message, link, metadata = {}, sendEmail = false, emailSubject = '', emailBody = '' }) {
  return await notifyUser(sellerEmail, {
    type,
    title,
    message,
    link: link || createPageUrl("SellerAffiliateManagement"),
    metadata,
    sendEmail,
    emailSubject,
    emailBody
  });
}

// Notify all admins (only works if caller has admin permissions)
export async function notifyAdmins({ type, title, message, link, metadata = {} }) {
  console.log(`\n👨‍💼 Attempting to notify admins...`);
  
  try {
    // Check if current user has permission
    const currentUser = await base44.auth.me();
    
    if (currentUser.role !== 'admin') {
      console.log(`⚠️ Skipping admin notifications - non-admin user cannot list all users`);
      return { success: 0, failed: 0 };
    }
    
    const allUsers = await base44.entities.User.list();
    const admins = allUsers.filter(u => u.role === 'admin');
    
    console.log(`Found ${admins.length} admins`);
    
    let successCount = 0;
    
    for (const admin of admins) {
      try {
        const notifications = Array.isArray(admin.notifications) ? [...admin.notifications] : [];
        const newNotification = {
          id: `admin-${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type,
          title,
          message,
          link: link || createPageUrl("AdminDashboard"),
          created_at: new Date().toISOString(),
          read: false,
          metadata
        };
        
        notifications.unshift(newNotification);
        
        await base44.entities.User.update(admin.id, {
          notifications: notifications.slice(0, 50)
        });
        
        successCount++;
      } catch (error) {
        console.error(`❌ Failed to notify admin ${admin.email}:`, error.message);
      }
    }
    
    console.log(`✅ Admins notified: ${successCount}/${admins.length}\n`);
    return { success: successCount, failed: admins.length - successCount };
  } catch (error) {
    console.error(`❌ Error notifying admins:`, error.message);
    return { success: 0, failed: 0 };
  }
}

// Batch notify multiple users
export async function sendBulkNotifications(emails, { type, title, message, link, metadata = {} }) {
  console.log(`\n📬 Bulk notification to ${emails.length} users`);
  
  let successCount = 0;
  let failCount = 0;
  
  for (const email of emails) {
    const notified = await notifyUser(email, { type, title, message, link, metadata });
    if (notified) successCount++;
    else failCount++;
  }
  
  console.log(`✅ Bulk complete: ${successCount} success, ${failCount} failed\n`);
  return { success: successCount, failed: failCount };
}

// Affiliate-specific notification helpers
export const AffiliateNotifications = {
  // When affiliate applies to a program
  applicationSubmitted: async (programId, programName, sellerEmail, sellerName, affiliateName) => {
    return await notifySeller(sellerEmail, {
      type: 'affiliate_application',
      title: '🎯 New Affiliate Application',
      message: `${affiliateName} applied to promote "${programName}"`,
      link: createPageUrl("SellerAffiliateManagement"),
      metadata: { program_id: programId },
      sendEmail: true,
      emailSubject: `New Affiliate Application: ${programName}`,
      emailBody: `Hello ${sellerName},\n\n${affiliateName} has applied to become an affiliate for your program "${programName}".\n\nReview the application in your Seller Dashboard.`
    });
  },
  
  // When seller approves/rejects application
  applicationReviewed: async (affiliateEmail, programName, approved, note = '', programId) => {
    return await notifyUser(affiliateEmail, {
      type: approved ? 'affiliate_approved' : 'affiliate_rejected',
      title: approved ? '🎉 Application Approved!' : '❌ Application Not Approved',
      message: approved 
        ? `Your application for "${programName}" has been approved!` 
        : `Your application for "${programName}" was not approved. ${note}`,
      link: approved ? createPageUrl("AffiliateHub") : createPageUrl("AffiliateProgramBrowser"),
      metadata: { program_id: programId },
      sendEmail: true,
      emailSubject: `Affiliate Application Update: ${programName}`,
      emailBody: approved 
        ? `Congratulations! You can now promote "${programName}" and start earning commissions.`
        : `Your application was not approved. ${note}`
    });
  },
  
  // When program status changes
  programStatusChanged: async (programId, programName, action, sellerName) => {
    const configs = {
      paused: {
        title: 'Program Paused',
        message: `"${programName}" has been paused. Your links remain active.`
      },
      resumed: {
        title: 'Program Resumed!',
        message: `"${programName}" is active again. Continue promoting!`
      },
      ended: {
        title: 'Program Ended',
        message: `"${programName}" has been permanently closed.`
      },
      commission_increased: {
        title: 'Commission Increased! 💰',
        message: `Commission rate for "${programName}" has been increased!`
      },
      commission_decreased: {
        title: 'Commission Rate Changed',
        message: `Commission rate for "${programName}" has been updated.`
      }
    };
    
    const config = configs[action];
    if (!config) return { success: 0, failed: 0 };
    
    return await notifyAffiliatesOfProgram(programId, {
      type: `program_${action}`,
      title: config.title,
      message: config.message,
      link: createPageUrl("AffiliateDashboard"),
      sendEmail: action === 'ended',
      emailTemplate: action === 'ended' ? {
        subject: `Program Ended: ${programName}`,
        body: `Hi {{affiliate_name}},\n\n${config.message}\n\nPending commissions will still be processed.`
      } : null
    });
  },
  
  // When items added to program
  itemsAdded: async (programId, programName, itemNames) => {
    return await notifyAffiliatesOfProgram(programId, {
      type: 'items_added',
      title: '🆕 New Items Available',
      message: `New items added to "${programName}": ${itemNames.join(', ')}`,
      link: createPageUrl("AffiliateDashboard")
    });
  }
};

// Sales-specific notification helpers
export const SalesNotifications = {
  // New order to seller
  newOrder: async (order, sellerEmail, sellerName) => {
    return await notifySeller(sellerEmail, {
      type: 'order_new',
      title: '🎉 New Order Received!',
      message: `New order for ${order.item_name}. Total: $${(order.total_amount_cents / 100).toFixed(2)}`,
      link: createPageUrl("SellerOrderManagement"),
      metadata: { order_id: order.id, order_number: order.order_number },
      sendEmail: true,
      emailSubject: `New Order #${order.order_number || order.id.substring(0, 12)}`,
      emailBody: `You received a new order!\n\nItem: ${order.item_name}\nQuantity: ${order.quantity || 1}\nTotal: $${(order.total_amount_cents / 100).toFixed(2)}\nBuyer: ${order.buyer_name}`
    });
  },
  
  // Order shipped to buyer
  orderShipped: async (order, trackingNumber) => {
    return await notifyUser(order.buyer_email, {
      type: 'order_shipped',
      title: '📦 Your Order Has Shipped!',
      message: `Order for ${order.item_name} is on its way. Tracking: ${trackingNumber}`,
      link: createPageUrl("OrderManagement"),
      metadata: { order_id: order.id, tracking_number: trackingNumber },
      sendEmail: true,
      emailSubject: `Order Shipped - Tracking Available`,
      emailBody: `Your order is on the way!\n\nItem: ${order.item_name}\nTracking: ${trackingNumber}`
    });
  }
};

// Course-specific notification helpers
export const CourseNotifications = {
  // New enrollment to instructor
  newEnrollment: async (order, course, instructorEmail) => {
    return await notifySeller(instructorEmail, {
      type: 'course_enrollment',
      title: '🎓 New Student Enrolled!',
      message: `${order.buyer_name} enrolled in "${course.title}"`,
      link: createPageUrl("CoursesHub"),
      metadata: { course_id: course.id, order_id: order.id },
      sendEmail: true,
      emailSubject: `New Student: ${course.title}`,
      emailBody: `A new student has enrolled!\n\nCourse: ${course.title}\nStudent: ${order.buyer_name}\nRevenue: $${(order.seller_payout_cents / 100).toFixed(2)}`
    });
  }
};

// Job-specific notification helpers
export const JobNotifications = {
  // New application to client
  newApplication: async (job, applicantName, clientEmail) => {
    return await notifySeller(clientEmail, {
      type: 'job_application',
      title: '💼 New Job Application',
      message: `${applicantName} applied to "${job.title}"`,
      link: createPageUrl("FreelancerJobsDashboard"),
      metadata: { job_id: job.id },
      sendEmail: true,
      emailSubject: `New Application: ${job.title}`,
      emailBody: `You received a new job application!\n\nJob: ${job.title}\nApplicant: ${applicantName}`
    });
  }
};

export default {
  notifyUser,
  notifyAffiliatesOfProgram,
  notifySeller,
  notifyAdmins,
  sendBulkNotifications,
  AffiliateNotifications,
  SalesNotifications,
  CourseNotifications,
  JobNotifications
};