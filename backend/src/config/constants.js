module.exports = {
  // ─── Request Timeouts (ms) ───────────────────────────────────────────────────
  API_TIMEOUTS: {
    DEFAULT:  10000,
    HIBP:     12000,
    GITHUB:   10000,
    GOOGLE:   10000,
    WHOIS:     8000,
    PROBE:     7000,
    SHODAN:   10000,
    EMAILREP:  8000,
    HUNTER:   10000,
    WAYBACK:  10000,
    CRT:      10000,
    GRAVATAR:  6000,
    PASTE:     8000,
  },

  // ─── Rate Limiting ───────────────────────────────────────────────────────────
  RATE_LIMITS: {
    MAX_SCANS_PER_HOUR: 5,
    WINDOW_MS: 60 * 60 * 1000,
  },

  // ─── Cache ───────────────────────────────────────────────────────────────────
  CACHE_TTL: 86400, // 24 hours

  // ─── Risk Score Thresholds ───────────────────────────────────────────────────
  RISK_THRESHOLDS: {
    CRITICAL: 9,
    HIGH:     7,
    MEDIUM:   4,
    LOW:      0,
  },

  // ─── Username Probe Platforms (Sherlock-style) ────────────────────────────────
  // Each entry: { name, url (use {} as placeholder), category }
  USERNAME_PLATFORMS: [
    // Social Media
    { name: 'Twitter/X',    url: 'https://twitter.com/{}',                   category: 'Social Media'   },
    { name: 'Instagram',    url: 'https://www.instagram.com/{}/',             category: 'Social Media'   },
    { name: 'TikTok',       url: 'https://www.tiktok.com/@{}',               category: 'Social Media'   },
    { name: 'Pinterest',    url: 'https://www.pinterest.com/{}/',             category: 'Social Media'   },
    { name: 'Snapchat',     url: 'https://www.snapchat.com/add/{}',          category: 'Social Media'   },
    { name: 'Reddit',       url: 'https://www.reddit.com/user/{}',           category: 'Social Media'   },
    { name: 'Tumblr',       url: 'https://{}.tumblr.com',                    category: 'Social Media'   },
    { name: 'Flickr',       url: 'https://www.flickr.com/people/{}',         category: 'Social Media'   },
    { name: 'VK',           url: 'https://vk.com/{}',                        category: 'Social Media'   },
    { name: 'Mastodon',     url: 'https://mastodon.social/@{}',              category: 'Social Media'   },
    // Video / Streaming
    { name: 'YouTube',      url: 'https://www.youtube.com/@{}',              category: 'Video'          },
    { name: 'Twitch',       url: 'https://www.twitch.tv/{}',                 category: 'Video'          },
    { name: 'Vimeo',        url: 'https://vimeo.com/{}',                     category: 'Video'          },
    { name: 'Dailymotion',  url: 'https://www.dailymotion.com/{}',           category: 'Video'          },
    // Developer
    { name: 'GitHub',       url: 'https://github.com/{}',                    category: 'Developer'      },
    { name: 'GitLab',       url: 'https://gitlab.com/{}',                    category: 'Developer'      },
    { name: 'Bitbucket',    url: 'https://bitbucket.org/{}',                 category: 'Developer'      },
    { name: 'CodePen',      url: 'https://codepen.io/{}',                    category: 'Developer'      },
    { name: 'Replit',       url: 'https://replit.com/@{}',                   category: 'Developer'      },
    { name: 'HackerNews',   url: 'https://news.ycombinator.com/user?id={}',  category: 'Developer'      },
    { name: 'npm',          url: 'https://www.npmjs.com/~{}',                category: 'Developer'      },
    { name: 'DockerHub',    url: 'https://hub.docker.com/u/{}',              category: 'Developer'      },
    { name: 'StackOverflow',url: 'https://stackoverflow.com/users/{}',       category: 'Developer'      },
    // Blogging / Writing
    { name: 'Medium',       url: 'https://medium.com/@{}',                   category: 'Blogging'       },
    { name: 'Dev.to',       url: 'https://dev.to/{}',                        category: 'Blogging'       },
    { name: 'Hashnode',     url: 'https://hashnode.com/@{}',                 category: 'Blogging'       },
    { name: 'Substack',     url: 'https://substack.com/@{}',                 category: 'Blogging'       },
    { name: 'WordPress',    url: 'https://{}.wordpress.com',                 category: 'Blogging'       },
    // Q&A
    { name: 'Quora',        url: 'https://www.quora.com/profile/{}',         category: 'Q&A'            },
    // Identity / Profile
    { name: 'Keybase',      url: 'https://keybase.io/{}',                    category: 'Identity'       },
    { name: 'Gravatar',     url: 'https://en.gravatar.com/{}',               category: 'Identity'       },
    { name: 'About.me',     url: 'https://about.me/{}',                      category: 'Identity'       },
    { name: 'Linktree',     url: 'https://linktr.ee/{}',                     category: 'Identity'       },
    { name: 'Carrd',        url: 'https://{}.carrd.co',                      category: 'Identity'       },
    // Gaming
    { name: 'Steam',        url: 'https://steamcommunity.com/id/{}',         category: 'Gaming'         },
    { name: 'Chess.com',    url: 'https://www.chess.com/member/{}',          category: 'Gaming'         },
    { name: 'Lichess',      url: 'https://lichess.org/@/{}',                 category: 'Gaming'         },
    { name: 'Roblox',       url: 'https://www.roblox.com/user.aspx?username={}', category: 'Gaming'    },
    // Music
    { name: 'Spotify',      url: 'https://open.spotify.com/user/{}',         category: 'Music'          },
    { name: 'Last.fm',      url: 'https://www.last.fm/user/{}',              category: 'Music'          },
    { name: 'SoundCloud',   url: 'https://soundcloud.com/{}',                category: 'Music'          },
    // Messaging
    { name: 'Telegram',     url: 'https://t.me/{}',                          category: 'Messaging'      },
    // Tech / Business
    { name: 'ProductHunt',  url: 'https://www.producthunt.com/@{}',          category: 'Tech'           },
    { name: 'AngelList',    url: 'https://angel.co/u/{}',                    category: 'Tech'           },
    // Design
    { name: 'Dribbble',     url: 'https://dribbble.com/{}',                  category: 'Design'         },
    { name: 'Behance',      url: 'https://www.behance.net/{}',               category: 'Design'         },
    // Creator Economy
    { name: 'Patreon',      url: 'https://www.patreon.com/{}',               category: 'Creator'        },
    { name: 'Ko-fi',        url: 'https://ko-fi.com/{}',                     category: 'Creator'        },
    // Fitness
    { name: 'Strava',       url: 'https://www.strava.com/athletes/{}',       category: 'Fitness'        },
    // Education
    { name: 'Duolingo',     url: 'https://www.duolingo.com/profile/{}',      category: 'Education'      },
  ],

  // ─── Remediation Guidance (per source) ───────────────────────────────────────
  REMEDIATION: {
    HaveIBeenPwned: [
      'Change passwords for all breached accounts immediately',
      'Enable two-factor authentication (use authenticator app, not SMS)',
      'Check if the breached password was reused on any other service',
      'Use a password manager (Bitwarden, 1Password) to generate unique passwords',
      'Monitor your accounts for suspicious login activity',
    ],
    GitHub: [
      'Set your email to private: GitHub Settings → Emails → Keep my email address private',
      'Audit public repos for accidentally committed secrets (use truffleHog or git-secrets)',
      'Review commit history: git log --all --full-history to find old exposed files',
      'Enable secret scanning alerts on all repositories (Settings → Security)',
      'Rotate any API keys or tokens found in commit history immediately',
    ],
    WHOIS: [
      'Enable WHOIS privacy protection on all registered domains ($0–$2/year)',
      'Use a privacy-protecting registrar (Namecheap, Cloudflare Registrar)',
      'Consider registering future domains under a business entity instead of personal name',
    ],
    CertificateTransparency: [
      'Review all discovered subdomains for forgotten or insecure services',
      'Decommission unused subdomains — point them to a maintenance page or remove DNS entries',
      'Ensure all live services have valid, up-to-date SSL/TLS certificates',
      'Audit admin/dev/staging subdomains for authentication requirements',
    ],
    UsernameProbe: [
      'Review each found profile for personal information you did not intend to make public',
      'Use different usernames across platforms to reduce cross-platform correlation',
      'Remove phone numbers, home addresses, and other personal details from public bios',
      'Enable privacy settings on each platform (restrict profile visibility)',
      'Delete accounts on platforms you no longer actively use',
    ],
    EmailReputation: [
      'Stop posting your email on public websites, forums, and open-source commits',
      'Use a separate "public" email address for developer work and open-source contributions',
      'Enable spam filtering and phishing protection on your primary email provider',
      'Use email aliases (SimpleLogin, AnonAddy) for signing up to third-party services',
    ],
    Google: [
      'Use Google Search Console to request removal of outdated or sensitive indexed pages',
      'Contact websites directly to request content takedown or edit',
      'Submit a Google personal information removal request for sensitive data',
      'Set up Google Alerts for your name and email to monitor new exposures',
    ],
    Pastebin: [
      'Report pastes containing your credentials to Pastebin for removal',
      'Change any passwords found in paste dumps immediately',
      'Search paste sites regularly using your email and name as queries',
    ],
    Gravatar: [
      'Review your Gravatar profile and remove personal details (location, bio, linked accounts)',
      'Consider using a generated avatar not linked to your real email address',
      'Check what websites display your Gravatar — any with your email will show it',
    ],
    Wayback: [
      'Submit a page removal request to archive.org (they honor requests within days)',
      'Add a robots.txt disallow rule to prevent future archiving of sensitive pages',
      'Contact the original website to remove or redact sensitive content',
    ],
    DEFAULT: [
      'Review and reduce publicly visible personal information on this platform',
      'Enable maximum privacy settings where available',
      'Monitor your digital presence quarterly using this tool',
    ],
  },

  // ─── Common email providers (skip WHOIS/domain searches for these) ──────────
  COMMON_EMAIL_PROVIDERS: [
    'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'protonmail.com',
    'icloud.com', 'me.com', 'live.com', 'aol.com', 'mail.com', 'yandex.com',
    'zoho.com', 'fastmail.com', 'tutanota.com', 'hey.com', 'pm.me',
  ],
};
