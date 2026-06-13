export const BRANDING = {
  appName:       process.env.NEXT_PUBLIC_APP_NAME      || 'DocChat',
  appTagline:    process.env.NEXT_PUBLIC_APP_TAGLINE   || 'Chat with your documents',
  primaryColor:  process.env.NEXT_PUBLIC_PRIMARY_COLOR || '#ffffff',
  logoEmoji:     process.env.NEXT_PUBLIC_LOGO_EMOJI    || '✦',
  companyName:   process.env.NEXT_PUBLIC_COMPANY_NAME  || 'Powered by Apex Automation',
  supportEmail:  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'apex.automation.work@gmail.com',
  maxFileSizeMB: Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB) || 50,
  footerText:    process.env.NEXT_PUBLIC_FOOTER_TEXT   || 'AI can make mistakes. Verify important information.',
} as const;
