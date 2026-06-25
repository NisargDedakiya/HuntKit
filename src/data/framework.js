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
      { name: 'subfinder',    cmd: 'subfinder -d target.com -o subs.txt', desc: 'Fast passive subdomain discovery tool to gather subdomains using search engines and public APIs.' },
      { name: 'dnsx',         cmd: 'cat subs.txt | dnsx -resp', desc: 'Fast and multi-purpose DNS toolkit to validate domains and resolve IP addresses.' },
      { name: 'httpx',        cmd: 'cat subs.txt | httpx -title -tech-detect -status-code', desc: 'Fast and multi-purpose HTTP toolkit to probe active web servers, grab titles, and detect tech stack.' },
      { name: 'gau',          cmd: 'echo target.com | gau --threads 5', desc: 'Fetch known URLs from AlienVault Open Threat Exchange, Wayback Machine, and Common Crawl.' },
      { name: 'waybackurls',  cmd: 'echo target.com | waybackurls', desc: 'Fetch URLs from the Wayback Machine for a domain to discover old API endpoints and assets.' },
      { name: 'trufflehog',   cmd: 'trufflehog github --org=target', desc: 'Scan git repositories for high-entropy secrets and sensitive credentials.' },
      { name: 'amass',        cmd: 'amass enum -d target.com -o amass.txt', desc: 'In-depth subdomain enumeration tool using active and passive techniques, scraping, and DNS resolution.' },
      { name: 'shodan',       cmd: 'shodan search hostname:target.com', desc: 'Search engine for internet-connected devices to find open ports, services, and vulnerabilities.' },
    ],
  },
  {
    category: 'Scanning',
    tools: [
      { name: 'nmap',         cmd: 'nmap -sV -sC -T4 -p- target.com', desc: 'Network exploration and port scanner utility to discover open ports and service versions.' },
      { name: 'gobuster',     cmd: 'gobuster dir -u https://target.com -w big.txt -x php,js,json', desc: 'Brute-force directories, files, DNS subdomains, and virtual hosts.' },
      { name: 'feroxbuster',  cmd: 'feroxbuster -u https://target.com -w raft-medium.txt', desc: 'Fast directory content discovery tool written in Rust to recursively brute-force paths.' },
      { name: 'arjun',        cmd: 'arjun -u https://target.com/api/endpoint', desc: 'HTTP parameter discovery suite to find hidden GET/POST parameters.' },
      { name: 'x8',           cmd: "x8 -u 'https://target.com/?' -w params.txt", desc: 'High-performance HTTP parameter discovery tool to find hidden parameters.' },
      { name: 'linkfinder',   cmd: 'python3 linkfinder.py -i https://target.com -o cli', desc: 'Python script to find endpoints and parameters in JavaScript files.' },
      { name: 'whatweb',      cmd: 'whatweb https://target.com', desc: 'Identify website technologies, including CMS, blogging platforms, Javascript libraries, and servers.' },
    ],
  },
  {
    category: 'Fuzzing',
    tools: [
      { name: 'ffuf',         cmd: 'ffuf -u https://target.com/FUZZ -w wordlist.txt -mc 200,301,302', desc: 'Fast web fuzzer written in Go to discover directories, parameters, and virtual hosts.' },
      { name: 'dalfox',       cmd: "echo 'https://target.com' | dalfox pipe", desc: 'Powerful tool for automated XSS scanning, parameter analysis, and payload verification.' },
      { name: 'xsstrike',     cmd: "python3 xsstrike.py -u 'https://target.com?q=test'", desc: 'Advanced XSS detection suite equipped with parameter analysis, WAF bypass, and payload generation.' },
      { name: 'sqlmap',       cmd: "sqlmap -u 'https://target.com?id=1' --dbs --batch", desc: 'Automated SQL injection and database takeover tool to exploit database vulnerabilities.' },
      { name: 'ghauri',       cmd: "ghauri -u 'https://target.com?id=1'", desc: 'Advanced SQL injection tool to detect and exploit SQLi vulnerabilities.' },
      { name: 'tplmap',       cmd: "python3 tplmap.py -u 'https://target.com?name=test'", desc: 'Automated Server-Side Template Injection (SSTI) detection and exploitation tool.' },
    ],
  },
  {
    category: 'Exploitation',
    tools: [
      { name: 'jwt_tool',     cmd: 'python3 jwt_tool.py <token> -T', desc: 'Toolkit for validating, tempering, and exploiting JSON Web Tokens (JWT).' },
      { name: 'graphw00f',    cmd: 'python3 main.py -d -f -t https://target.com', desc: 'GraphQL identification and fingerprinting tool to discover server endpoints and schemas.' },
      { name: 'nuclei',       cmd: 'nuclei -u https://target.com -t cves/ -t exposures/', desc: 'Fast, template-based vulnerability scanner to query targets using predefined YAML templates.' },
      { name: 'subjack',      cmd: 'subjack -w subs.txt -t 100 -ssl -o takeover.txt', desc: 'Subdomain takeover tool designed to verify dangling CNAME records.' },
      { name: 'metasploit',   cmd: 'msfconsole -q', desc: 'Penetration testing framework to find, exploit, and validate vulnerabilities.' },
    ],
  },
  {
    category: 'Utilities',
    tools: [
      { name: 'curl',         cmd: 'curl -v -X POST https://target.com/api -d "param=value"', desc: 'Command line tool to transfer data to or from a server using various protocols.' },
      { name: 'nc',           cmd: 'nc -lvnp 4444', desc: 'Netcat utility for reading and writing data across network connections using TCP or UDP.' },
      { name: 'anew',         cmd: 'cat new_subs.txt | anew all_subs.txt', desc: 'Append unique lines from stdin to a file, preventing duplicate items.' },
      { name: 'gf',           cmd: 'gau target.com | gf xss | dalfox pipe', desc: 'A wrapper around grep to easily search patterns (like XSS, SSRF, LFI) in text files.' },
      { name: 'qsreplace',    cmd: "cat urls.txt | qsreplace 'FUZZ'", desc: 'Replace query string values in URLs from stdin with a custom payload.' },
      { name: 'jq',           cmd: 'curl https://api.target.com | jq .', desc: 'Command-line JSON processor to slice, filter, map, and transform JSON data.' },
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
