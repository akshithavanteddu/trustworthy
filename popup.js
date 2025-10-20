chrome.runtime.sendMessage({ action: "getTrustScore" }, (result) => {
    const totalScoreDiv = document.getElementById("totalScore");
    const detailsList = document.getElementById("details");
  
    const statusText = result.total >= 80 ? "Safe" : result.total >= 50 ? "Moderate" : "Not Safe";
    totalScoreDiv.textContent = `${result.total.toFixed(0)} / 100 (${statusText})`;
    totalScoreDiv.classList.add(
      result.total >= 80 ? "safe" : result.total >= 50 ? "moderate" : "danger"
    );
  
    const friendlyNames = {
      ssl: "SSL Certification",
      domainReputation: "Domain Reputation",
      phishing: "Phishing Check",
      blacklist: "Blacklist Check",
      socialLinks: "Social Links Presence",
      dns: "DNS & Registrar Check"
    };
  
    for (const [key, value] of Object.entries(result)) {
      if (key === "total") continue;
      const li = document.createElement("li");
      const label = friendlyNames[key] || key;
      const status = value >= 80 ? "Safe" : value >= 50 ? "Moderate" : "Not Safe";
      const colorClass = value >= 80 ? "safe" : value >= 50 ? "moderate" : "danger";
  
      li.innerHTML = `
        <span class="factor-name">${label}</span>
        <span class="factor-score ${colorClass}">${value}/100 - ${status}</span>
      `;
      detailsList.appendChild(li);
    }
  });
  
  