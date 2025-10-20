chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === "getTrustScore") {
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        const result = await calculateTrustScore(tabs[0].url, tabs[0].id);
        sendResponse(result);
      });
      return true;
    }
  });
  
  async function calculateTrustScore(tabUrl, tabId) {
    const urlObj = new URL(tabUrl);
    const hostname = urlObj.hostname;
  
    const scores = {
      ssl: tabUrl.startsWith("https://") ? 100 : 0,
      domainReputation: await getDomainReputation(hostname),
      phishing: await checkPhishing(tabUrl),
      blacklist: await checkBlacklist(hostname),
      socialLinks: await detectSocialLinks(tabId),
      dns: await getDomainDetails(hostname)
    };
  
    const total = (
      scores.ssl +
      scores.domainReputation +
      scores.phishing +
      scores.blacklist +
      scores.socialLinks +
      scores.dns
    ) / 6;
  
    return { ...scores, total };
  }
  
  async function getDomainReputation(domain) {
    const fakeDomainAges = {
      "google.com": 100,
      "example.com": 70,
      "facebook.com": 90
    };
    return fakeDomainAges[domain] || 60;
  }
  
  async function checkPhishing(tabUrl) {
    try {
      const res = await fetch("https://safebrowsing.googleapis.com/v4/threatMatches:find?key=AIzaSyByMLZEp1jAa-iCQiYdH3Blx8SyMTGRoj0", {
        method: "POST",
        body: JSON.stringify({
          client: { clientId: "trust-extension", clientVersion: "1.0" },
          threatInfo: {
            threatTypes: ["MALWARE", "SOCIAL_ENGINEERING"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url: tabUrl }]
          }
        }),
        headers: { "Content-Type": "application/json" }
      });
      const result = await res.json();
      return result.matches ? 0 : 100;
    } catch (error) {
      console.error("Phishing check failed:", error);
      return 50;
    }
  }
  
  async function checkBlacklist(domain) {
    const blacklisted = ["badsite.com", "malicious.com"];
    return blacklisted.includes(domain) ? 0 : 100;
  }
  
  async function detectSocialLinks(tabId) {
    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: () => {
          const socialSites = ['facebook.com', 'twitter.com', 'linkedin.com', 'instagram.com', 'youtube.com'];
          const links = Array.from(document.querySelectorAll('a')).map(a => a.href);
          return socialSites.some(site => links.some(link => link.includes(site)));
        }
      });
  
      return result ? 100 : 30;
    } catch (err) {
      console.error('Social link detection failed:', err);
      return 50;
    }
  }
  
  async function getDomainDetails(domain) {
    const apiKey = "ECW7cPRsl0u9f68dpys41rPKiTDWJ9Fl";
    try {
      const res = await fetch(`https://api.apilayer.com/whois/query?domain=${domain}`, {
        headers: { apikey: apiKey }
      });
      const data = await res.json();
  
      const registrarSafe = data.registrar_name && !data.registrar_name.toLowerCase().includes("privacy");
      const countrySafe = data.country && !["RU", "CN", "IR"].includes(data.country);
  
      return (registrarSafe && countrySafe) ? 100 : 50;
    } catch (err) {
      console.error("Domain detail lookup failed:", err);
      return 50;
    }
  }
  