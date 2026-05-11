document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('calc-form');
    const resultsCard = document.getElementById('results');
    const tbody = document.querySelector('#breakdown-table tbody');
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');

    const formatDateForInput = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Default: Start date = Today, End date = +30 days
    if (startDateInput && endDateInput) {
        const today = new Date();
        startDateInput.value = formatDateForInput(today);
        
        const defaultEndDate = new Date(today);
        defaultEndDate.setDate(defaultEndDate.getDate() + 30);
        endDateInput.value = formatDateForInput(defaultEndDate);
    }

    const formatCurr = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num);

    let currentData = { daily: [], weekly: [], monthly: [] };

    const renderTable = () => {
        const viewTypeRadio = document.querySelector('input[name="view-type"]:checked');
        const viewType = viewTypeRadio ? viewTypeRadio.value : 'daily';
        const data = currentData[viewType];
        
        const thead = document.querySelector('#breakdown-table thead tr');
        if (thead) {
            let firstCol = 'Date';
            if (viewType === 'monthly') firstCol = 'Month';
            if (viewType === 'weekly') firstCol = 'Week';
            thead.innerHTML = `
                <th>${firstCol}</th>
                <th>Trades Done</th>
                <th>Starting Prop</th>
                <th>${viewType === 'monthly' ? "Month's Profit" : viewType === 'weekly' ? "Week's Profit" : "Day's Profit"}</th>
                <th>End Balance</th>
            `;
        }

        let allRows = '';
        if (data) {
            if (viewType === 'daily') {
                let currentMonthKey = '';
                let currentWeekKey = '';
                data.forEach(row => {
                    if (row.monthKey !== currentMonthKey) {
                        let monthData = currentData.monthly.find(m => m.key === row.monthKey);
                        let mProfit = monthData ? monthData.profit : 0;
                        let mProfitStr = mProfit > 0 ? '+' + formatCurr(mProfit) : formatCurr(mProfit);
                        let mColor = mProfit > 0 ? 'color: #10b981;' : 'color: var(--text-primary);';
                        
                        allRows += `<tr class="month-row" style="background-color: rgba(15, 23, 42, 0.6);">
                            <td colspan="3" style="font-weight: bold; font-size: 1.05rem; padding-top: 1rem; padding-bottom: 0.5rem; color: var(--text-primary); text-align: left;">${row.monthName} Earning</td>
                            <td style="font-weight: bold; font-size: 1.05rem; padding-top: 1rem; padding-bottom: 0.5rem; text-align: right; ${mColor}">${mProfitStr}</td>
                            <td style="padding-top: 1rem; padding-bottom: 0.5rem;"></td>
                        </tr>`;
                        currentMonthKey = row.monthKey;
                    }
                    if (row.weekKey !== currentWeekKey) {
                        let weekData = currentData.weekly.find(w => w.key === row.weekKey);
                        let wProfit = weekData ? weekData.profit : 0;
                        let wProfitStr = wProfit > 0 ? '+' + formatCurr(wProfit) : formatCurr(wProfit);
                        let wColor = wProfit > 0 ? 'color: #10b981;' : 'color: var(--text-primary);';
                        
                        allRows += `<tr class="week-row" style="background-color: rgba(30, 41, 59, 0.4);">
                            <td colspan="3" style="font-weight: 600; font-size: 0.95rem; padding-left: 1.5rem; color: var(--text-primary); border-left: 2px solid var(--accent-primary); text-align: left;">${row.weekName} Earning</td>
                            <td style="font-weight: 600; font-size: 0.95rem; text-align: right; ${wColor}">${wProfitStr}</td>
                            <td></td>
                        </tr>`;
                        currentWeekKey = row.weekKey;
                    }
                    let opacityStyle = (row.isWeekend && !row.includeWeekends) ? 'opacity: 0.6;' : '';
                    allRows += `
                        <tr class="day-row" style="${opacityStyle}">
                            <td style="padding-left: 2.5rem; text-align: left;">${row.dateString}${row.weekendLabel || ''}</td>
                            <td>${row.trades}</td>
                            <td>${formatCurr(row.startBalance)}</td>
                            <td class="${row.tradesToday > 0 ? 'profit-positive' : ''}">${row.tradesToday > 0 ? '+' : ''}${formatCurr(row.profit)}</td>
                            <td>${formatCurr(row.endBalance)}</td>
                        </tr>
                    `;
                });
            } else {
                data.forEach(row => {
                    let opacityStyle = (row.isWeekend && !row.includeWeekends) ? 'opacity: 0.6;' : '';
                    allRows += `
                        <tr style="${opacityStyle}">
                            <td style="text-align: left;">${row.dateString}${row.weekendLabel || ''}</td>
                            <td>${row.trades}</td>
                            <td>${formatCurr(row.startBalance)}</td>
                            <td class="${row.tradesToday > 0 ? 'profit-positive' : ''}">${row.tradesToday > 0 ? '+' : ''}${formatCurr(row.profit)}</td>
                            <td>${formatCurr(row.endBalance)}</td>
                        </tr>
                    `;
                });
            }
        }
        tbody.innerHTML = allRows;
    };

    document.querySelectorAll('input[name="view-type"]').forEach(radio => {
        radio.addEventListener('change', () => {
            if (currentData.daily.length > 0) {
                renderTable();
            }
        });
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Grab inputs
        const initial = parseFloat(document.getElementById('initial').value);
        const interestStr = document.getElementById('interest').value;
        const interest = parseFloat(interestStr) / 100;
        const tradesPerDay = parseInt(document.getElementById('trades').value);
        const startDateVal = document.getElementById('startDate').value;
        const endDateVal = document.getElementById('endDate').value;
        const includeWeekends = document.getElementById('include-weekends').checked;

        // Calculate number of days between start and end date
        const startDateObj = new Date(startDateVal);
        startDateObj.setHours(0, 0, 0, 0);
        const endDateObj = new Date(endDateVal);
        endDateObj.setHours(0, 0, 0, 0);
        
        // Ensure at least 1 day difference (total days = diff + 1 to include start date)
        let totalDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 3600 * 24)) + 1;
        if (totalDays <= 0) totalDays = 1;

        // Setup for projection loop
        let currentBalance = initial;
        let totalTradesSoFar = 0;
        
        // Helper to get week of month
        const getWeekOfMonth = (date) => {
            const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
            const firstDayOfWeek = firstDayOfMonth.getDay() || 7;
            const offsetDate = date.getDate() + firstDayOfWeek - 2;
            return Math.floor(offsetDate / 7) + 1;
        };

        // Clear old results
        currentData.daily = [];
        currentData.weekly = [];
        currentData.monthly = [];

        // Proceed day by day to show the breakdown the user asked for
        for (let day = 1; day <= totalDays; day++) {
            let startBalance = currentBalance;
            let dayProfit = 0;

            // Create the specific calendar date for this row
            let currentDateObj = new Date(startDateObj);
            currentDateObj.setDate(currentDateObj.getDate() + day - 1);
            
            let dayOfWeek = currentDateObj.getDay(); 
            let isWeekend = (dayOfWeek === 6 || dayOfWeek === 0);

            // Determine if we trade this day
            let tradesToday = tradesPerDay;
            if (!includeWeekends && isWeekend) {
                tradesToday = 0;
            }
            
            // Loop through the fixed number of trades per day, compounding each trade
            for(let t = 0; t < tradesToday; t++) {
                let tradeProfit = currentBalance * interest;
                dayProfit += tradeProfit;
                currentBalance += tradeProfit;
                totalTradesSoFar++;
            }

            let weekendLabel = isWeekend ? '&nbsp;<span style="color:var(--text-secondary);font-size:0.8rem">(Weekend)</span>' : '';
            let dateString = currentDateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
            
            let monthKey = currentDateObj.getFullYear() + '-' + currentDateObj.getMonth();
            let monthName = currentDateObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

            let weekNum = getWeekOfMonth(currentDateObj);
            let suffix = 'th';
            if (weekNum === 1) suffix = 'st';
            else if (weekNum === 2) suffix = 'nd';
            else if (weekNum === 3) suffix = 'rd';
            
            let weekKey = monthKey + '-W' + weekNum;
            let weekName = `${weekNum}${suffix} Week`;

            currentData.daily.push({
                dateString: dateString,
                weekendLabel: weekendLabel,
                trades: totalTradesSoFar,
                startBalance: startBalance,
                profit: dayProfit,
                endBalance: currentBalance,
                isWeekend: isWeekend,
                includeWeekends: includeWeekends,
                tradesToday: tradesToday,
                monthKey: monthKey,
                monthName: monthName,
                weekKey: weekKey,
                weekName: weekName
            });

            if (currentData.weekly.length === 0 || currentData.weekly[currentData.weekly.length - 1].key !== weekKey) {
                currentData.weekly.push({
                    key: weekKey,
                    dateString: weekName,
                    trades: totalTradesSoFar,
                    startBalance: startBalance,
                    profit: dayProfit,
                    endBalance: currentBalance,
                    isWeekend: false,
                    includeWeekends: true,
                    tradesToday: tradesToday,
                    weekendLabel: ''
                });
            } else {
                let currentWeek = currentData.weekly[currentData.weekly.length - 1];
                currentWeek.profit += dayProfit;
                currentWeek.endBalance = currentBalance;
                currentWeek.tradesToday += tradesToday;
                currentWeek.trades = totalTradesSoFar;
            }

            if (currentData.monthly.length === 0 || currentData.monthly[currentData.monthly.length - 1].key !== monthKey) {
                currentData.monthly.push({
                    key: monthKey,
                    dateString: monthName,
                    trades: totalTradesSoFar,
                    startBalance: startBalance,
                    profit: dayProfit,
                    endBalance: currentBalance,
                    isWeekend: false,
                    includeWeekends: true,
                    tradesToday: tradesToday,
                    weekendLabel: ''
                });
            } else {
                let currentMonth = currentData.monthly[currentData.monthly.length - 1];
                currentMonth.profit += dayProfit;
                currentMonth.endBalance = currentBalance;
                currentMonth.tradesToday += tradesToday;
                currentMonth.trades = totalTradesSoFar;
            }
        }

        renderTable();

        // Generate the summary block stats over the entire timeframe
        const finalBalance = currentBalance;
        const totalProfit = finalBalance - initial;
        const roi = (totalProfit / initial) * 100;

        document.getElementById('res-final').textContent = formatCurr(finalBalance);
        document.getElementById('res-profit').textContent = formatCurr(totalProfit);
        document.getElementById('res-roi').textContent = roi.toFixed(2) + '%';

        resultsCard.classList.remove('hidden');
        resultsCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    const downloadPdfBtn = document.getElementById('download-pdf');
    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', () => {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            doc.setFontSize(18);
            doc.setTextColor(30, 41, 59);
            doc.text("Trading Compound Breakdown", 14, 20);

            doc.autoTable({
                html: '#breakdown-table',
                startY: 28,
                theme: 'striped',
                styles: {
                    font: 'helvetica',
                    fontSize: 10,
                    cellPadding: 5,
                    textColor: [51, 65, 85]
                },
                headStyles: {
                    fillColor: [56, 189, 248], // Primary accent color
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                    halign: 'left' // Align header text properly
                },
                columnStyles: {
                    0: { halign: 'left' },
                    1: { halign: 'right' },
                    2: { halign: 'right' },
                    3: { halign: 'right' },
                    4: { halign: 'right' }
                },
                didParseCell: function(data) {
                    // Replace Rupee symbol for PDF compatability (helvetica doesn't support unicode ₹ natively)
                    if (data.cell.text && data.cell.text.length > 0) {
                        for (let i = 0; i < data.cell.text.length; i++) {
                            data.cell.text[i] = data.cell.text[i].replace(/₹/g, 'Rs. ');
                        }
                    }
                    // Check for weekend rows to add slight opacity
                    if (data.row.raw && data.row.raw.style && data.row.raw.style.opacity) {
                        data.cell.styles.textColor = [148, 163, 184];
                    }
                    
                    if (data.row.raw && data.row.raw.classList && data.row.raw.classList.contains('month-row')) {
                        data.cell.styles.fontStyle = 'bold';
                        data.cell.styles.fillColor = [226, 232, 240]; // slate-200
                        data.cell.styles.textColor = [15, 23, 42]; // slate-900
                        if (data.column.index === 0) data.cell.styles.halign = 'left';
                    } else if (data.row.raw && data.row.raw.classList && data.row.raw.classList.contains('week-row')) {
                        data.cell.styles.fontStyle = 'bold';
                        data.cell.styles.fillColor = [241, 245, 249]; // slate-100
                        data.cell.styles.textColor = [51, 65, 85]; // slate-700
                        if (data.column.index === 0) {
                            data.cell.styles.halign = 'left';
                            data.cell.styles.cellPadding = { left: 10, top: 5, bottom: 5, right: 5 };
                        }
                    } else if (data.row.raw && data.row.raw.classList && data.row.raw.classList.contains('day-row')) {
                        if (data.column.index === 0) {
                            data.cell.styles.cellPadding = { left: 18, top: 5, bottom: 5, right: 5 };
                        }
                    }

                    // Highlight positive profit clearly
                    if (data.section === 'body' && data.column.index === 3) {
                        const cellText = data.cell.text && data.cell.text.length > 0 ? data.cell.text[0] : '';
                        if (cellText && cellText.includes('+')) {
                            data.cell.styles.textColor = [16, 185, 129]; // Emerald color
                            data.cell.styles.fontStyle = 'bold';
                        }
                    }
                }
            });

            doc.save('Trading_Breakdown.pdf');
        });
    }
});
