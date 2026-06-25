// src/data/framework.js

export const PLATFORMS = ['Bugcrowd', 'HackerOne', 'Intigriti', 'YesWeHack', 'Private'];
export const TARGET_STATUSES = ['Active', 'Paused', 'Submitted', 'Rewarded', 'Closed'];
export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Info'];
export const NOTE_CATEGORIES = [
  { key: 'General',   emoji: '📋' },
  { key: 'Endpoints', emoji: '🔗' },
  { key: 'Payloads',  emoji: '💉' },
  { key: 'Evidence',  emoji: '📸' },
  { key: 'Misc',      emoji: '🗒️' },
];
export const VULN_TYPES = [
  'XSS','SQLi','IDOR','SSRF','CSRF','RCE','LFI',
  'Open Redirect','Auth Bypass','JWT Issue','OAuth Misconfig',
  'SSTI','XXE','GraphQL','Host Header','Subdomain Takeover',
  'Info Disclosure','Other',
];
export const FINDING_STATUSES = [
  'Found','PoC Ready','Submitted','Triaged','Rewarded','Duplicate','N/A',
];

export const PHASES = [
  {
    id: 1, name: 'Reconnaissance', emoji: '🔭', color: '#00D4FF',
    tasks: [
      { label: 'Passive DNS enumeration',         tool: 'Amass / Subfinder',   method: 'OSINT'      },
      { label: 'Subdomain brute-forcing',          tool: 'Subfinder + dnsx',    method: 'Active DNS' },
      { label: 'Shodan / Censys / FOFA scan',      tool: 'Shodan CLI',          method: 'OSINT'      },
      { label: 'ASN & IP range mapping',           tool: 'whois / bgp.he.net',  method: 'OSINT'      },
      { label: 'Google dorks & GitHub leaks',      tool: 'gau / trufflehog',    method: 'Passive'    },
      { label: 'Wayback URL harvest',              tool: 'waybackurls / gau',   method: 'Passive'    },
      { label: 'Certificate transparency logs',    tool: 'crt.sh / certspotter',method: 'OSINT'      },
      { label: 'Cloud asset enumeration',          tool: 'cloudfox / S3Scanner', method: 'OSINT'     },
    ],
  },
  {
    id: 2, name: 'Scanning & Fingerprinting', emoji: '📡', color: '#A855F7',
    tasks: [
      { label: 'Port & service scan',              tool: 'nmap -sV -sC',        method: 'Active'  },
      { label: 'Web tech fingerprint',             tool: 'whatweb / wappalyzer', method: 'Passive' },
      { label: 'Directory & file bruteforce',      tool: 'gobuster / feroxbuster',method:'Active'  },
      { label: 'JS file analysis',                 tool: 'LinkFinder / SecretFinder', method:'Active'},
      { label: 'Parameter discovery',              tool: 'Arjun / x8',          method: 'Active'  },
      { label: '403/401 bypass checks',            tool: 'byp4xx / curl',       method: 'Active'  },
      { label: 'API endpoint discovery',           tool: 'kiterunner',          method: 'Active'  },
      { label: 'Virtual host enumeration',         tool: 'ffuf VHOST mode',     method: 'Active'  },
    ],
  },
  {
    id: 3, name: 'Vulnerability Discovery', emoji: '🎯', color: '#F59E0B',
    tasks: [
      { label: 'XSS — reflected, stored, DOM',     tool: 'dalfox / XSStrike',   method: 'Fuzzing' },
      { label: 'SQL Injection testing',            tool: 'sqlmap / ghauri',     method: 'Fuzzing' },
      { label: 'IDOR / BOLA testing',              tool: 'Burp Suite / manual', method: 'Manual'  },
      { label: 'SSRF probing',                     tool: 'ffuf + Collaborator', method: 'Active'  },
      { label: 'Open redirect testing',            tool: 'qsreplace / manual',  method: 'Active'  },
      { label: 'CSRF checks',                      tool: 'Burp Suite',          method: 'Manual'  },
      { label: 'GraphQL introspection abuse',      tool: 'graphw00f / InQL',    method: 'Active'  },
      { label: 'OAuth / JWT misconfig',            tool: 'jwt_tool / manual',   method: 'Manual'  },
      { label: 'SSTI detection',                   tool: 'tplmap / manual',     method: 'Fuzzing' },
      { label: 'Host header injection',            tool: 'curl / Burp Suite',   method: 'Manual'  },
      { label: 'Subdomain takeover check',         tool: 'subjack / nuclei',    method: 'Active'  },
      { label: 'XXE injection testing',            tool: 'Burp Suite / manual', method: 'Manual'  },
    ],
  },
  {
    id: 4, name: 'Exploitation & PoC', emoji: '💥', color: '#EF4444',
    tasks: [
      { label: 'Reproduce the bug cleanly',        tool: 'curl / Burp Repeater', method: 'Manual'        },
      { label: 'Craft minimal PoC payload',        tool: 'manual / python',      method: 'Manual'        },
      { label: 'Capture full HTTP req/res',        tool: 'Burp Suite Logger',    method: 'Manual'        },
      { label: 'Screen record / screenshot proof', tool: 'OBS / flameshot',      method: 'Documentation' },
      { label: 'Assess real-world impact',         tool: 'Manual analysis',      method: 'Analysis'      },
      { label: 'Chain with other vulns if possible',tool: 'Manual',             method: 'Manual'        },
    ],
  },
  {
    id: 5, name: 'Reporting', emoji: '📝', color: '#10B981',
    tasks: [
      { label: 'Write clear, concise title',       tool: 'Text editor',          method: 'Writing'    },
      { label: 'Describe vuln & root cause',       tool: 'Markdown',             method: 'Writing'    },
      { label: 'Steps to reproduce (numbered)',    tool: 'Markdown',             method: 'Writing'    },
      { label: 'Assess impact & CVSS score',       tool: 'CVSS Calculator',      method: 'Analysis'   },
      { label: 'Attach PoC + screenshots',         tool: 'HackerOne / Bugcrowd', method: 'Submission' },
      { label: 'Suggest remediation steps',        tool: 'Manual',               method: 'Writing'    },
      { label: 'Review scope compliance',          tool: 'Program policy',       method: 'Compliance' },
    ],
  },
];

export const TOOLS_REFERENCE = [
  {
    category: 'Recon',
    tools: [
      { name: 'subfinder',    cmd: 'subfinder -d target.com -o subs.txt' },
      { name: 'dnsx',         cmd: 'cat subs.txt | dnsx -resp' },
      { name: 'httpx',        cmd: 'cat subs.txt | httpx -title -tech-detect -status-code' },
      { name: 'gau',          cmd: 'echo target.com | gau --threads 5' },
      { name: 'waybackurls',  cmd: 'echo target.com | waybackurls' },
      { name: 'trufflehog',   cmd: 'trufflehog github --org=target' },
      { name: 'amass',        cmd: 'amass enum -d target.com -o amass.txt' },
      { name: 'shodan',       cmd: 'shodan search hostname:target.com' },
    ],
  },
  {
    category: 'Scanning',
    tools: [
      { name: 'nmap',         cmd: 'nmap -sV -sC -T4 -p- target.com' },
      { name: 'gobuster',     cmd: 'gobuster dir -u https://target.com -w big.txt -x php,js,json' },
      { name: 'feroxbuster',  cmd: 'feroxbuster -u https://target.com -w raft-medium.txt' },
      { name: 'arjun',        cmd: 'arjun -u https://target.com/api/endpoint' },
      { name: 'x8',           cmd: "x8 -u 'https://target.com/?' -w params.txt" },
      { name: 'linkfinder',   cmd: 'python3 linkfinder.py -i https://target.com -o cli' },
      { name: 'whatweb',      cmd: 'whatweb https://target.com' },
    ],
  },
  {
    category: 'Fuzzing',
    tools: [
      { name: 'ffuf',         cmd: 'ffuf -u https://target.com/FUZZ -w wordlist.txt -mc 200,301,302' },
      { name: 'dalfox',       cmd: "echo 'https://target.com' | dalfox pipe" },
      { name: 'xsstrike',     cmd: "python3 xsstrike.py -u 'https://target.com?q=test'" },
      { name: 'sqlmap',       cmd: "sqlmap -u 'https://target.com?id=1' --dbs --batch" },
      { name: 'ghauri',       cmd: "ghauri -u 'https://target.com?id=1'" },
      { name: 'tplmap',       cmd: "python3 tplmap.py -u 'https://target.com?name=test'" },
    ],
  },
  {
    category: 'Exploitation',
    tools: [
      { name: 'jwt_tool',     cmd: 'python3 jwt_tool.py <token> -T' },
      { name: 'graphw00f',    cmd: 'python3 main.py -d -f -t https://target.com' },
      { name: 'nuclei',       cmd: 'nuclei -u https://target.com -t cves/ -t exposures/' },
      { name: 'subjack',      cmd: 'subjack -w subs.txt -t 100 -ssl -o takeover.txt' },
      { name: 'metasploit',   cmd: 'msfconsole -q' },
    ],
  },
  {
    category: 'Utilities',
    tools: [
      { name: 'curl',         cmd: 'curl -v -X POST https://target.com/api -d "param=value"' },
      { name: 'nc',           cmd: 'nc -lvnp 4444' },
      { name: 'anew',         cmd: 'cat new_subs.txt | anew all_subs.txt' },
      { name: 'gf',           cmd: 'gau target.com | gf xss | dalfox pipe' },
      { name: 'qsreplace',    cmd: "cat urls.txt | qsreplace 'FUZZ'" },
      { name: 'jq',           cmd: 'curl https://api.target.com | jq .' },
    ],
  },
];

export const ONELINERS = [
  { title: 'Full Recon Pipeline',       cmd: 'subfinder -d target.com | dnsx -resp | httpx -title -tech-detect | tee live.txt' },
  { title: 'XSS from Wayback',          cmd: "echo target.com | waybackurls | gf xss | qsreplace '\">' | dalfox pipe" },
  { title: 'Param Fuzz Chain',          cmd: 'arjun -u https://target.com/api -oJ p.json && ffuf -u "https://target.com/api?FUZZ=test" -w p.json' },
  { title: 'Subdomain Takeover',        cmd: 'subfinder -d target.com -o subs.txt && subjack -w subs.txt -t 100 -ssl' },
  { title: 'JS Secret Hunter',          cmd: 'gau target.com | grep "\\.js$" | httpx -mc 200 | while read url; do python3 secretfinder.py -i $url -o cli; done' },
  { title: 'SSRF Blind via Collab',     cmd: 'cat urls.txt | qsreplace "https://your.burp.collab" | httpx -silent' },
];
