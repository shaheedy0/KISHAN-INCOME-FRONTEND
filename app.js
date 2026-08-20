const API_BASE_URL = "https://kishan-income-backend.onrender.com/api";

// 1. Fetch Background Photo / Config on Load
async function loadSiteConfig() {
    try {
        const res = await fetch(`${API_BASE_URL}/config/public`);
        const data = await res.json();
        if (data.bg_image_url) {
            document.body.style.backgroundImage = `url('${data.bg_image_url}')`;
        }
    } catch (err) {
        console.warn("Using default background image");
    }
}

// 2. Tab Navigation Handler
function switchTab(tabName) {
    // Hide all tab sections
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.add('hidden'));
    
    // Deactivate all bottom navigation buttons
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    // Display selected tab section
    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) targetTab.classList.remove('hidden');

    // Highlight selected nav button
    const targetNav = document.getElementById(`nav-${tabName}`);
    if (targetNav) targetNav.classList.add('active');
}

// 3. Register New Member
async function register() {
    const name = document.getElementById("reg-name") ? document.getElementById("reg-name").value : "";
    const phone = document.getElementById("reg-phone") ? document.getElementById("reg-phone").value : "";
    const password = document.getElementById("reg-password") ? document.getElementById("reg-password").value : "";
    const referral_code = document.getElementById("reg-ref") ? document.getElementById("reg-ref").value : "";
    const gender = document.getElementById("reg-gender") ? document.getElementById("reg-gender").value : "Male";
    const msg = document.getElementById("reg-msg");

    if (!phone || !password) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Please provide phone number and password.";
        }
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                full_names: name, 
                phone_number: phone, 
                password, 
                referral_code, 
                gender: gender || "Male",
                dob: "2000-01-01" 
            })
        });
        
        const data = await response.json();

        if (response.ok) {
            if (msg) {
                msg.style.color = "green";
                msg.innerText = "Registration successful! Redirecting to login...";
            }
            setTimeout(() => switchTab("home"), 1500);
        } else {
            if (msg) {
                msg.style.color = "red";
                if (data.errors && data.errors.length > 0) {
                    msg.innerText = data.errors[0].msg; 
                } else {
                    msg.innerText = data.message || "Registration failed.";
                }
            }
        }
    } catch (err) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Server connection error.";
        }
    }
}

// 4. Login Member
async function login() {
    const phone = document.getElementById("login-phone") ? document.getElementById("login-phone").value : "";
    const password = document.getElementById("login-password") ? document.getElementById("login-password").value : "";
    const msg = document.getElementById("login-msg");

    if (!phone || !password) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Phone number and password required.";
        }
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone_number: phone, password })
        });
        const data = await response.json();

        if (response.ok) {
            localStorage.setItem("jwtToken", data.token);
            if (msg) msg.innerText = "";
            switchTab("home");
            fetchBalance();
        } else {
            if (msg) {
                msg.style.color = "red";
                msg.innerText = data.message || "Invalid credentials.";
            }
        }
    } catch (err) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Server connection error.";
        }
    }
}

// 5. Fetch Balance & Sync All UI Stats
async function fetchBalance() {
    const token = localStorage.getItem("jwtToken");
    if (!token) return;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            method: "GET",
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await response.json();
        
        if (response.ok) {
            const user = data.user || data;
            const balance = user.wallet_balance || 0;
            const formattedBalance = Number(balance).toLocaleString("en-US", { minimumFractionDigits: 2 });

            // Sync Header Phone
            if (user.phone_number && document.getElementById("header-user-phone")) {
                document.getElementById("header-user-phone").innerText = user.phone_number;
            }

            // Sync Balances
            if (document.getElementById("mine-wallet-balance")) {
                document.getElementById("mine-wallet-balance").innerText = formattedBalance;
            }
            if (document.getElementById("mine-total-balance")) {
                document.getElementById("mine-total-balance").innerText = formattedBalance;
            }

            // Sync Home Dashboard Stats
            if (document.getElementById("stat-deposit")) {
                document.getElementById("stat-deposit").innerText = Number(user.total_deposits || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });
            }
            if (document.getElementById("stat-withdraw")) {
                document.getElementById("stat-withdraw").innerText = Number(user.total_withdrawals || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });
            }
            if (document.getElementById("stat-income")) {
                document.getElementById("stat-income").innerText = Number(user.sacco_income || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });
            }
            if (document.getElementById("stat-today")) {
                document.getElementById("stat-today").innerText = Number(user.today_earnings || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });
            }
            if (document.getElementById("stat-invites")) {
                document.getElementById("stat-invites").innerText = user.invite_count || 0;
            }
            if (document.getElementById("stat-team")) {
                document.getElementById("stat-team").innerText = user.team_count || 0;
            }
            if (document.getElementById("stat-team-income")) {
                document.getElementById("stat-team-income").innerText = Number(user.team_income || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });
            }

            // Sync Referral Code Across Tabs
            const refCode = user.referral_code || "-";
            if (document.getElementById("user-ref-code")) {
                document.getElementById("user-ref-code").innerText = refCode;
            }
            if (document.getElementById("team-ref-code")) {
                document.getElementById("team-ref-code").innerText = refCode;
            }

            // Check Admin Permissions
            const adminBtn = document.getElementById("admin-btn");
            if (adminBtn) {
                if (user.is_admin === 1) {
                    adminBtn.classList.remove("hidden");
                } else {
                    adminBtn.classList.add("hidden");
                }
            }
        }
    } catch (err) {
        console.error("Failed to update profile data", err);
    }
}

// 6. Deposit Funds
async function deposit() {
    const amount = document.getElementById("deposit-amount").value;
    const provider = document.getElementById("deposit-provider").value;
    const token = localStorage.getItem("jwtToken");
    const msg = document.getElementById("dash-msg");

    if (!amount || amount <= 0) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Enter a valid amount.";
        }
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/momo/deposit`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ amount: Number(amount), provider })
        });
        const data = await response.json();
        
        if (msg) {
            msg.style.color = response.ok ? "green" : "red";
            msg.innerText = data.message || "Deposit request initialized.";
        }
        fetchBalance();
    } catch (err) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Deposit request failed.";
        }
    }
}

// 7. Withdraw Funds
async function withdraw() {
    const amount = document.getElementById("withdraw-amount").value;
    const provider = document.getElementById("withdraw-provider").value;
    const token = localStorage.getItem("jwtToken");
    const msg = document.getElementById("withdraw-msg");

    if (!amount || amount <= 0) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Enter a valid amount.";
        }
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/momo/withdraw`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ amount: Number(amount), provider })
        });
        const data = await response.json();
        
        if (msg) {
            msg.style.color = response.ok ? "green" : "red";
            msg.innerText = data.message || "Withdrawal request submitted.";
        }
        fetchBalance();
    } catch (err) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Withdrawal request failed.";
        }
    }
}

// 8. Copy Referral Code
function copyReferral() {
    const refCodeElem = document.getElementById("user-ref-code") || document.getElementById("team-ref-code");
    const refCode = refCodeElem ? refCodeElem.innerText : "";
    if (refCode && refCode !== "-") {
        navigator.clipboard.writeText(refCode);
        alert(`Referral Code Copied: ${refCode}`);
    } else {
        alert("Referral code not available yet.");
    }
}

// 9. Logout
function logout() {
    localStorage.removeItem("jwtToken");
    location.reload();
}

// --- ADMIN CONTROL PANEL --- //

// 10. Protected Admin Panel Security Gate
async function openAdminPanel() {
    const adminPin = prompt("🔒 Enter Admin Security Password:");
    if (!adminPin) return;

    const token = localStorage.getItem("jwtToken");

    try {
        const response = await fetch(`${API_BASE_URL}/admin/verify-pin`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ admin_pin: adminPin })
        });
        const data = await response.json();

        if (response.ok) {
            switchTab('admin');
            loadAdminStats();
            loadAllMembers();
        } else {
            alert(data.message || "Invalid Admin Password!");
        }
    } catch (err) {
        alert("Server error verifying password.");
    }
}

// 11. Fetch Admin Statistics & Pending Requests
async function loadAdminStats() {
    const token = localStorage.getItem("jwtToken");
    try {
        const response = await fetch(`${API_BASE_URL}/admin/stats`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await response.json();
        
        if (response.ok) {
            if (document.getElementById("admin-total-users")) {
                document.getElementById("admin-total-users").innerText = data.total_users || 0;
            }
            if (document.getElementById("admin-total-deposits")) {
                document.getElementById("admin-total-deposits").innerText = Number(data.total_deposits || 0).toLocaleString();
            }
            
            // Render pending withdrawals
            const list = document.getElementById("admin-withdrawals-list");
            if (list) {
                if (data.pending_withdrawals && data.pending_withdrawals.length > 0) {
                    list.innerHTML = data.pending_withdrawals.map(item => `
                        <div style="border-bottom: 1px solid #eee; padding: 8px 0; display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <strong>${item.phone_number}</strong><br>
                                <small>${Number(item.amount).toLocaleString()} UGX (${item.provider})</small>
                            </div>
                            <button onclick="approveWithdrawal(${item.id})" style="background: #28a745; color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 11px; cursor: pointer;">Approve</button>
                        </div>
                    `).join('');
                } else {
                    list.innerHTML = `<p style="font-size: 12px; color: #777;">No pending withdrawals.</p>`;
                }
            }
        }
    } catch (err) {
        console.error("Admin stats fetch failed", err);
    }
}

// 12. Fetch All Members Directory & Financial Overview
async function loadAllMembers() {
    const token = localStorage.getItem("jwtToken");
    const tbody = document.getElementById("admin-members-table-body");
    if (!tbody) return;

    try {
        const response = await fetch(`${API_BASE_URL}/admin/members/all`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await response.json();

        if (response.ok && data.members && data.members.length > 0) {
            tbody.innerHTML = data.members.map(member => {
                const joinDate = member.created_at ? new Date(member.created_at).toLocaleDateString() : '-';
                const balance = Number(member.wallet_balance || 0).toLocaleString();
                const totalInvested = Number(member.total_invested || 0).toLocaleString();

                return `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 6px;">${joinDate}</td>
                        <td style="padding: 6px;"><strong>${member.phone_number}</strong></td>
                        <td style="padding: 6px;">${member.full_names || '-'}</td>
                        <td style="padding: 6px; color: green; font-weight: bold;">${balance} UGX</td>
                        <td style="padding: 6px; color: #00a2ff;">${totalInvested} UGX</td>
                        <td style="padding: 6px;">
                            <button onclick="quickSelectMember('${member.phone_number}')" style="background: #0f2b4c; color: white; border: none; padding: 3px 6px; border-radius: 4px; font-size: 10px; cursor: pointer;">Edit</button>
                        </td>
                    </tr>
                `;
            }).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="6" style="padding: 10px; text-align: center; color: #777;">No members found.</td></tr>`;
        }
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" style="padding: 10px; text-align: center; color: red;">Failed to load members directory.</td></tr>`;
    }
}

// 13. Quick Select Member into Balance Editing Field
function quickSelectMember(phone) {
    const input = document.getElementById("admin-target-phone");
    if (input) {
        input.value = phone;
        input.focus();
    }
}

// 14. Approve Withdrawal Request
async function approveWithdrawal(requestId) {
    const token = localStorage.getItem("jwtToken");
    try {
        const response = await fetch(`${API_BASE_URL}/admin/withdraw/approve`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ request_id: requestId })
        });
        const data = await response.json();
        alert(data.message || "Withdrawal status updated.");
        loadAdminStats();
    } catch (err) {
        alert("Failed to approve withdrawal.");
    }
}

// 15. Manual Balance Adjustment
async function adminAdjustBalance() {
    const phone = document.getElementById("admin-target-phone").value;
    const amount = document.getElementById("admin-adjust-amount").value;
    const token = localStorage.getItem("jwtToken");
    const msg = document.getElementById("admin-msg");

    if (!phone || !amount) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Please provide target phone number and adjustment amount.";
        }
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/admin/balance/adjust`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ phone_number: phone, amount: Number(amount) })
        });
        const data = await response.json();

        if (msg) {
            msg.style.color = response.ok ? "green" : "red";
            msg.innerText = data.message || "Balance update process completed.";
        }
        
        if (response.ok) {
            document.getElementById("admin-target-phone").value = "";
            document.getElementById("admin-adjust-amount").value = "";
            loadAllMembers();
        }
    } catch (err) {
        if (msg) {
            msg.style.color = "red";
            msg.innerText = "Error executing balance update.";
        }
    }
}