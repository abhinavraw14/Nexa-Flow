const { passwordVerfication } = require('@/emailTemplate/emailVerfication');

const { Resend } = require('resend');

const sendMail = async ({
  email,
  name,
  link,
  senderEmail,
  subject = 'Verify your email | NexaFlow',
  type = 'emailVerfication',
  emailToken,
}: {
  email: string;
  name: string;
  link: string;
  senderEmail: string;
  subject?: string;
  type?: string;
  emailToken?: string;
}) => {
  const resend = new Resend(process.env.RESEND_API);

  const { data } = await resend.emails.send({
    from: senderEmail,
    to: email,
    subject,
    html: passwordVerfication({ name, link }),
  });

  return data;
};

module.exports = sendMail;

export {};
