/**
 * Validation utilities for form inputs
 * Includes disposable/junk email domain blocking
 */

// =====================================================
// DISPOSABLE / JUNK EMAIL DOMAIN BLOCKLIST
// =====================================================
const BLOCKED_DOMAINS = new Set([
    // Mailinator family
    'mailinator.com', 'mailinator2.com', 'mailinator.net', 'mailinator.org',
    // Guerrilla Mail family
    'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamail.info',
    'guerrillamail.biz', 'guerrillamail.de', 'grr.la', 'sharklasers.com', 'guerrillamailblock.com',
    'spam4.me', 'yopmail.com', 'yopmail.fr', 'cool.fr.nf', 'jetable.fr.nf',
    'nospam.ze.tc', 'nomail.xl.cx', 'mega.zik.dj', 'speed.1s.fr',
    'courriel.fr.nf', 'moncourrier.fr.nf', 'monemail.fr.nf',
    // 10 Minute Mail
    '10minutemail.com', '10minutemail.net', '10minutemail.org', '10minutemail.co.uk',
    '10minemail.com', '10mail.org',
    // Temp Mail family
    'tempmail.com', 'temp-mail.org', 'temp-mail.io', 'tempmail.net',
    'temporaryemail.com', 'temporaryemail.net', 'temporarymail.com',
    'throwam.com', 'throwaway.email', 'trashmail.com', 'trashmail.net',
    'trashmail.me', 'trashmail.at', 'trashmail.io', 'trashmail.org',
    // Fake mail
    'fakeinbox.com', 'fakemail.fr', 'fakemailgenerator.com', 'fakeinbox.net',
    'maildrop.cc', 'mailnull.com', 'mailnesia.com', 'mailscrap.com',
    // Spam Gourmet / Disposable
    'spamgourmet.com', 'spamgourmet.net', 'spamgourmet.org',
    'spamgurmet.com', 'spamgurmet.net',
    'spamboy.com', 'spaml.com', 'spamspot.com', 'spamthisplease.com',
    // Discard email
    'discardmail.com', 'discardmail.de', 'discard.email',
    // Crap mail
    'crapmail.org', 'crap.place',
    // Dodgy / Shitware
    'dodgit.com', 'jnxjn.com', 'loadby.us', 'lol.ovpn.to',
    // Fake / Burner
    'burnermail.io', 'boun.cr', 'boxforspam.com', 'binkmail.com',
    // GishPuppy / AnonymBox
    'gishpuppy.com', 'anonymbox.com', 'anonymouse.org',
    // Mailnull / Spamhole
    'spamhole.com', 'spampoison.com',
    // Nada
    'nada.email', 'nada.ltd',
    // Throwam
    'throwam.com', 'throwamessage.com',
    // Mail.td / TempInbox
    'tempinbox.com', 'tempinbox.co.uk', 'mail.td',
    // Mailexpire
    'mailexpire.com', 'mailmetrash.com',
    // Noclickemail
    'noclickemail.com',
    // Pookmail
    'pookmail.com',
    // Safetymail
    'safetymail.info',
    // Sneakemail
    'sneakemail.com',
    // Sogetthis
    'sogetthis.com',
    // Suremail
    'suremail.info',
    // Trashdevil
    'trashdevil.com', 'trashdevil.de',
    // Wh4f
    'wh4f.org',
    // Zoemail
    'zoemail.net',
    // Ymail (junk)
    'getairmail.com', 'getonemail.com', 'getonemail.net',
    // Mohmal
    'mohmal.com', 'mohmal.in', 'mohmal.tech',
    // Others
    'mailnew.com', 'koszmail.pl', 'jetable.com', 'jetable.net',
    'jetable.org', 'jetable.pp.ua',
    'spamfree24.org', 'spamfree24.de', 'spamfree24.eu', 'spamfree24.info',
    'spamfree24.net', 'spamfree24.com',
    'mailzilla.com', 'mailzilla.org',
    'mailslurp.com', 'inboxbear.com',
    'mytrashmail.com', 'fast-email.com', 'fast-mail.fr',
    'filzmail.com', 'fleckens.hu', 'fr33mail.info',
    'gawab.com', 'get1mail.com', 'geteit.com', 'getmails.eu',
    'givemail.com', 'givmail.com', 'goemailgo.com', 'gotmail.com',
    'h.mintemail.com', 'hatespam.org', 'herp.in',
    'hidemail.de', 'hidzz.com', 'hmamail.com', 'hopemail.biz',
    'hulapla.de', 'hushmail.com',
    'ieatspam.eu', 'ieatspam.info', 'ieh-mail.de', 'ihateyoualot.info',
    'iheartspam.org', 'imails.info', 'inboxclean.com', 'inboxclean.org',
    'instantemailaddress.com', 'internet-noise.com', 'ipoo.org',
    'iwantonemore.com',
    'jetable.com', 'jnxjn.com',
    'kasmail.com', 'killmail.net', 'killmail.com', 'klassmaster.net',
    'knol-power.nl', 'koch-industries.info',
    'lair.pro', 'lazyinbox.com', 'legitmail.net',
    'lol.ovpn.to', 'lopl.co.cc',
    'lortemail.dk', 'lovemeet.faith', 'lovemeleaveme.com',
    'lr78.com', 'luckymail.org', 'lukemail.info', 'luv2.us',
    'm4ilweb.info', 'mail114.net', 'mailbidon.com',
    'mailbiz.biz', 'mailblocks.com', 'mailbucket.org', 'mailc.net',
    'mailcan.com', 'mailcat.biz', 'mailchop.com', 'mailde.org',
    'maileater.com', 'mailed.ro', 'mailempty.com', 'mailfreeonline.com',
    'mailimate.com', 'mailinatar.com', 'mailingweb.com',
    'mailismagic.com', 'mailme.ir', 'mailme.lv', 'mailme24.com',
    'mailmed.com', 'mailmoat.com', 'mailnew.com',
    'mailpick.biz', 'mailproxsy.com', 'mailquack.com',
    'mailrock.biz', 'mailsac.com', 'mailscrap.com', 'mailseal.de',
    'mailshell.com', 'mailsiphon.com', 'mailslite.com',
    'mailsnull.com', 'mailsoul.com', 'mailspam.me', 'mailspam.xyz',
    'mailsparky.com', 'mailspeed.com', 'mailsucker.net',
    'mailtemp.info', 'mailtome.de', 'mailtothis.com',
    'mailzy.com',
    'makemetheking.com', 'malahov.de', 'manifestgenerator.com',
    'meltmail.com', 'messagebeamer.de', 'mezimails.com',
    'mintemail.com', 'misterpinball.de',
    'mobi.web.id', 'moburl.com', 'motorrad-meister.de',
    'mox.pp.ua', 'mt2009.com', 'muathegame.com',
    'mucincanon.com', 'mufux.com', 'mum.rs', 'mungbeansoup.net',
    'mutantwars.com', 'my10minutemail.com', 'myalias.pw',
    'mybisnis.online', 'mycorneroftheinter.net',
    'mymail-in.net', 'mytemp.email', 'myx.myftp.biz',
    'nepwk.com', 'netmails.com', 'netmails.net',
    'nezdiro.org', 'nik.freewww.com', 'noclickemail.com',
    'nobulk.com', 'nospam.ze.tc', 'nowmymail.net',
    'nullbox.info', 'nullemail.com',
    'onetimemail.net', 'onewaymail.com', 'online.ms',
    'opayq.com', 'opentrash.com', 'ordinaryamerican.net',
    'otherinbox.com',
    'papierkorb.me', 'parlimentpetitioner.info', 'passthepill.com',
    'patchek.cz', 'pcusers.net', 'pepbot.com', 'peterdethier.com',
    'pfui.ru', 'phytobio.ca', 'pimpedupmyspace.com', 'piplmail.info',
    'pjjkp.com', 'plexolan.de', 'pmmail.ro', 'podzone.net',
    'pokemail.net', 'polyfaust.com', 'poly-swarm.com',
    'postacam.net', 'postacim.net', 'poutineyoga.ca',
    'preventspam.eu', 'privatemailgenerator.com', 'proxymail.eu',
    'prtnx.com', 'punkass.com',
    'qisdo.com', 'qisoa.com', 'qsl.to', 'quickinbox.com',
    'quickmail.nl', 'quickmail.in',
    'r4nd0m.de', 'rcode.site', 'recode.me', 'reconmail.com',
    'reclaim.vision', 'recyclemail.dk',
    'rejectmail.com', 'reliable-mail.com', 'revolvingdooralan.com',
    'rklips.com', 'rmqkr.net', 'rppkn.com', 'rtrtr.com',
    'safetypost.de', 'safersignup.de',
    'san-kee.com', 'sandelf.de', 'sast.ro', 'saynotospams.com',
    'selfdestructingmail.com', 'sendspamhere.com',
    'sharedmailbox.org', 'shieldedmail.com', 'shiftmail.com',
    'shitware.nl', 'sibmail.com', 'sinnlos-mail.de', 'sirmax.com',
    'slopsbox.com', 'smapfree24.com', 'smapfree24.de',
    'smapfree24.eu', 'smapfree24.info', 'smapfree24.net',
    'smapfree24.org', 'smart-mail.info', 'smellfear.com',
    'smellrear.com', 'snakemail.com', 'snemail.com',
    'sofort-mail.de', 'sogetthis.com', 'soodonims.com',
    'spam.la', 'spam.su', 'spam4.me', 'spamam.com',
    'spamavert.com', 'spambob.com', 'spambob.net', 'spambob.org',
    'spamcannon.com', 'spamcannon.net', 'spamcero.com',
    'spamcon.org', 'spamcorpse.com', 'spamdag.com',
    'spamdecoy.net', 'spamex.com', 'spamfree.eu', 'spamgoes in.com',
    'spamhereplease.com', 'spamify.com', 'spaminator.de',
    'spamkill.info', 'spaml.de', 'spamlot.net',
    'spammatterss.com', 'spammenot.co.uk', 'spammenotok.com',
    'spammotel.com', 'spammy.host', 'spamok.com', 'spamooky.com',
    'spampa.net', 'spams.adamas.pl', 'spamserver.net',
    'spamserver.org', 'spamslicer.com', 'spamstack.net',
    'spamtroll.net',
    'spikio.com', 'squizzy.de', 'squizzy.eu', 'squizzy.net',
    'ssoia.com', 'startfu.com', 'stexsy.com', 'stinkefinger.net',
    'stop-my-spam.com', 'stop-my-spam.de',
    'stuffmail.de', 'super-auswahl.de', 'supergreatmail.com',
    'supermailer.jp', 'superstachel.de', 'suremail.info',
    'susi.ml', 'svk.jp',
    'sweetxxx.de', 'tempemail.co.za', 'tempemail.com',
    'tempinbox.com', 'tempmail.it', 'tempmail.pp.ua',
    'tempomail.fr', 'temporaryemail.us', 'temporaryforwarding.com',
    'temporaryinbox.com', 'temporarymailaddress.com',
    'thanksnospam.info', 'thismail.net', 'thismail.ru',
    'throwam.com', 'tilien.com', 'tittbit.in', 'tiv.cc',
    'tmail.com', 'tmailinator.com', 'toiea.com', 'toomail.biz',
    'torchmail.com', 'tradermail.info', 'trash-mail.at',
    'trash-mail.com', 'trash-mail.de', 'trash-mail.ga',
    'trash-mail.io', 'trash-mail.me', 'trash-mail.net',
    'trashemail.de', 'trashinbox.com', 'trashmail.at',
    'trashmail.io', 'trashmail.me', 'trashmail.net',
    'trashmailer.com', 'trashmailer.net', 'trashmailer.org',
    'trbvm.com', 'trg.pw', 'trickmail.net', 'trillianpro.com',
    'trollima.com', 'trya.me', 'tuttiforia.com', 'twinmail.de',
    'tyldd.com',
    'uggsrock.com', 'umail.net', 'uroid.com',
    'venompen.com', 'viditag.com', 'viewcastmedia.com',
    'viewcastmedia.net', 'viewcastmedia.org',
    'viralplays.com', 'vkcode.ru',
    'vmailpro.net', 'vomoto.com', 'vpn.st',
    'vsimcard.com', 'vubby.com',
    'walala.org', 'watch-harry-potter.com', 'webemail.me',
    'weg-werf-email.de', 'wegesendmail.de', 'welikecookies.com',
    'welshspirit.co.uk', 'wh4f.org', 'whatiaas.com',
    'whatpaas.com', 'whoproxy.com', 'wibblesmith.com',
    'wilemail.com', 'willhackforfood.biz',
    'willselfdestruct.com', 'winemaven.info',
    'wronghead.com', 'wuzupmail.net',
    'xagloo.com', 'xemaps.com', 'xent.com', 'xing886.top',
    'xkx.me', 'xn--9kq967o.com', 'xoxy.net',
    'xpected.org', 'xyzfree.net',
    'yapped.net', 'yeah.net', 'yepmail.net',
    'yert.ye.vc', 'yomail.info', 'yomailapi.com', 'yordanmail.cf',
    'you-spam.com', 'ypmail.webarnak.fr.eu.org', 'yuurok.com',
    'z1p.biz', 'za.com', 'zebins.com', 'zebins.eu',
    'zehnminutenmail.de', 'zetmail.com', 'zhcne.com',
    'zip.net', 'zipcad.com', 'zippiex.com', 'zipzaprap.com',
    'zippymail.info', 'zoaxe.com', 'zoemail.net', 'zoemail.org',
    'zomg.info', 'zumpul.com',
]);

// =====================================================
// GMAIL LOCAL-PART VALIDATION
// Rules based on Google's own Gmail requirements:
// - 6 to 30 characters
// - Letters (a-z), numbers (0-9), dots (.)
// - Cannot start or end with a dot
// - Cannot have consecutive dots (..)
// =====================================================
const validateGmailLocalPart = (local: string): { valid: boolean; error?: string } => {
    if (local.length < 6) {
        return { valid: false, error: 'Gmail address must have at least 6 characters before the @' };
    }
    if (local.length > 30) {
        return { valid: false, error: 'Gmail address is too long (max 30 characters before @)' };
    }
    if (!/^[a-z0-9.]+$/.test(local)) {
        return { valid: false, error: 'Gmail addresses can only contain letters, numbers, and dots' };
    }
    if (local.startsWith('.') || local.endsWith('.')) {
        return { valid: false, error: 'Gmail address cannot start or end with a dot' };
    }
    if (local.includes('..')) {
        return { valid: false, error: 'Gmail address cannot have consecutive dots (..)' };
    }
    return { valid: true };
};

// =====================================================
// MAIN EMAIL VALIDATOR
// =====================================================
export const validateEmail = (email: string): { valid: boolean; error?: string } => {
    if (!email || email.trim() === '') {
        return { valid: false, error: 'Email is required' };
    }

    const trimmed = email.trim().toLowerCase();

    // Basic format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
        return { valid: false, error: 'Please enter a valid email address (e.g., user@example.com)' };
    }

    const [local, domain] = trimmed.split('@');

    // Block disposable/junk domains
    if (BLOCKED_DOMAINS.has(domain)) {
        return {
            valid: false,
            error: `Temporary or disposable email addresses are not allowed. Please use a real email address (Gmail, Outlook, Yahoo, etc.).`
        };
    }

    // Extra validation for Gmail addresses
    if (domain === 'gmail.com') {
        const gmailCheck = validateGmailLocalPart(local);
        if (!gmailCheck.valid) {
            return gmailCheck;
        }
    }

    // General: domain must have at least one dot and a real TLD (2+ chars)
    const domainParts = domain.split('.');
    const tld = domainParts[domainParts.length - 1];
    if (tld.length < 2) {
        return { valid: false, error: 'Please enter a valid email address with a valid domain (e.g., .com, .org, .net)' };
    }

    return { valid: true };
};

export const validatePhone = (phone: string): { valid: boolean; error?: string } => {
    if (!phone || phone.trim() === '') {
        return { valid: false, error: 'Phone number is required' };
    }

    // Remove all spaces, dashes, parentheses, and other non-numeric characters except +
    const phoneClean = phone.replace(/[^0-9+]/g, '');

    // International phone number validation
    // Accepts:
    // - International format with country code: +XX XXXXXXXXXX (min 10 digits after +)
    // - Local format: 10-15 digits
    // - Must have at least 10 digits total

    // Check if it starts with + (international format)
    if (phoneClean.startsWith('+')) {
        // International format: +CountryCode followed by 7-14 digits (total 8-15 digits after +)
        // Examples: +1 234 567 8900, +92 300 1234567, +44 20 7123 4567
        // The regex /^\+[1-9][0-9]{7,14}$/ means:
        // ^\+ : Starts with a plus sign
        // [1-9] : Followed by a non-zero digit (country code starts)
        // [0-9]{7,14} : Followed by 7 to 14 digits (total 8 to 15 digits after +)
        if (!/^\+[1-9][0-9]{7,14}$/.test(phoneClean)) {
            return {
                valid: false,
                error: 'Please enter a valid international phone number (e.g., +1 234 567 8900, +92 300 1234567)'
            };
        }
    } else {
        // Local format: 10-15 digits
        // Examples: 0300-1234567, (555) 123-4567, 1234567890
        if (!/^[0-9]{10,15}$/.test(phoneClean)) {
            return {
                valid: false,
                error: 'Please enter a valid phone number (10-15 digits, or use international format with +)'
            };
        }
    }

    return { valid: true };
};

export const validatePassword = (password: string): { valid: boolean; error?: string } => {
    if (!password || password.trim() === '') {
        return { valid: false, error: 'Password is required' };
    }

    if (password.length < 10) {
        return { valid: false, error: 'Password must be at least 10 characters long' };
    }

    return { valid: true };
};

export const validatePasswordMatch = (password: string, confirmPassword: string): { valid: boolean; error?: string } => {
    if (password !== confirmPassword) {
        return { valid: false, error: 'Passwords do not match' };
    }

    return { valid: true };
};

export const validateName = (name: string): { valid: boolean; error?: string } => {
    if (!name || name.trim() === '') {
        return { valid: false, error: 'Name is required' };
    }

    if (name.trim().length < 2) {
        return { valid: false, error: 'Name must be at least 2 characters long' };
    }

    return { valid: true };
};
