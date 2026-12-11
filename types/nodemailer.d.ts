declare module "nodemailer" {
  type TransportOptions = {
    host: string;
    port: number;
    secure: boolean;
    auth: { user: string; pass: string };
    connectionTimeout: number;
    greetingTimeout: number;
    socketTimeout: number;
  };

  type Message = {
    from: { name: string; address: string };
    to: string;
    replyTo?: string;
    subject: string;
    text: string;
    html: string;
  };

  const nodemailer: {
    createTransport(options: TransportOptions): {
      sendMail(message: Message): Promise<unknown>;
      close(): void;
    };
  };

  export default nodemailer;
}
