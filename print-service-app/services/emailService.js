const nodemailer = require('nodemailer');

// This function initializes a test account with Ethereal and returns a transporter object.
const createTestTransporter = async () => {
  // Create a test account
  const testAccount = await nodemailer.createTestAccount();

  // Create a transporter object using the test account's SMTP details
  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: testAccount.user, // Ethereal user
      pass: testAccount.pass, // Ethereal password
    },
  });

  console.log('📧 Ethereal test account created:');
  console.log(`   User: ${testAccount.user}`);
  console.log(`   Pass: ${testAccount.pass}`);

  return transporter;
};


// This is our main email sending function
const sendEmail = async ({ to, subject, text, attachments }) => {
  try {
    const transporter = await createTestTransporter();

    const mailOptions = {
      from: '"Print Service App" <noreply@printservice.com>', // sender address
      to: to, // list of receivers
      subject: subject, // Subject line
      text: text, // plain text body
      attachments: attachments, // array of attachment objects
    };

    // Send mail with defined transport object
    const info = await transporter.sendMail(mailOptions);
    
    // Log the preview URL so we can see the sent email
    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    return { success: true, previewUrl: nodemailer.getTestMessageUrl(info) };

  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error };
  }
};

module.exports = { sendEmail };
