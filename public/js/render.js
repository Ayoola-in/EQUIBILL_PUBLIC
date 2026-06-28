const Render = {
  inventoryAndSelect(equipmentStore, currency, inventoryContainer, itemCountBadge, itemSearchInput) {
    inventoryContainer.innerHTML = '';
    if (equipmentStore.length === 0) {
      const div = document.createElement('div');
      div.style.color = '#6f8fa0';
      div.style.padding = '1rem';
      div.style.textAlign = 'center';
      div.textContent = '➕ Add equipment to start';
      inventoryContainer.appendChild(div);
    } else {
      equipmentStore.forEach(item => {
        const row = document.createElement('div');
        row.className = 'item-row';
        row.dataset.itemId = item.id;
        
        const info = document.createElement('span');
        info.className = 'item-info';
        info.textContent = item.name;
        
        const spanWrap = document.createElement('span');
        spanWrap.style.display = 'flex';
        spanWrap.style.alignItems = 'center';
        spanWrap.style.gap = '8px';
        
        const priceSpan = document.createElement('span');
        priceSpan.className = 'item-price';
        priceSpan.textContent = `${currency}${item.price.toFixed(2)}`;
        
        const editBtn = document.createElement('button');
        editBtn.className = 'small delete-btn edit-delete';
        editBtn.dataset.id = item.id;
        editBtn.dataset.action = 'edit';
        editBtn.style.background = '#ecf3fa';
        editBtn.style.padding = '0.5rem 0.9rem';
        editBtn.textContent = '✎';
        
        const delBtn = document.createElement('button');
        delBtn.className = 'small delete-btn';
        delBtn.dataset.id = item.id;
        delBtn.dataset.action = 'delete';
        delBtn.style.background = '#ffeae5';
        delBtn.textContent = '✕';
        
        spanWrap.appendChild(priceSpan);
        spanWrap.appendChild(editBtn);
        spanWrap.appendChild(delBtn);
        
        row.appendChild(info);
        row.appendChild(spanWrap);
        inventoryContainer.appendChild(row);
      });
    }
    itemCountBadge.textContent = `${equipmentStore.length} items`;
    this.searchOptions(equipmentStore, itemSearchInput?.value.trim().toLowerCase() || "", currency, document.getElementById('dropdownOptions'));
  },

  searchOptions(items, query, currency, dropdownOptions) {
    if (!dropdownOptions) return;
    dropdownOptions.innerHTML = '';
    
    let filtered = items;
    if (query !== "") {
      filtered = items.filter(item => item.name.toLowerCase().includes(query));
    }
    
    if (filtered.length === 0) {
      const div = document.createElement('div');
      div.className = 'no-option';
      div.textContent = '❌ No equipment found';
      dropdownOptions.appendChild(div);
    } else {
      filtered.forEach(item => {
        const div = document.createElement('div');
        div.className = 'dropdown-option';
        div.dataset.id = item.id;
        div.dataset.name = item.name;
        div.dataset.price = item.price;
        
        const nameSpan = document.createElement('span');
        nameSpan.style.fontWeight = '500';
        nameSpan.textContent = item.name;
        
        const priceSpan = document.createElement('span');
        priceSpan.className = 'option-price';
        priceSpan.textContent = `${currency}${item.price.toFixed(2)}`;
        
        div.appendChild(nameSpan);
        div.appendChild(priceSpan);
        dropdownOptions.appendChild(div);
      });
    }
  },

  billRows(billLines, currency, billRowsBody) {
    billRowsBody.innerHTML = '';
    if (billLines.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      td.style.padding = '1.2rem';
      td.style.textAlign = 'center';
      td.style.color = '#6f8fa0';
      td.textContent = 'No items added';
      tr.appendChild(td);
      billRowsBody.appendChild(tr);
    } else {
      billLines.forEach(line => {
        const tr = document.createElement('tr');
        
        const tdName = document.createElement('td');
        tdName.textContent = line.itemName;
        
        const tdQty = document.createElement('td');
        tdQty.textContent = line.quantity.toFixed(2);
        
        const tdUnit = document.createElement('td');
        tdUnit.textContent = `${currency}${line.unitPrice.toFixed(2)}`;
        
        const tdSub = document.createElement('td');
        tdSub.textContent = `${currency}${line.subtotal.toFixed(2)}`;
        
        const tdActions = document.createElement('td');
        tdActions.className = 'actions-cell no-print';
        
        const editBtn = document.createElement('button');
        editBtn.className = 'icon-btn edit-btn';
        editBtn.title = 'Edit quantity';
        editBtn.textContent = '✎';
        editBtn.onclick = () => window.editBillLineQuantity(line.id);
        
        const delBtn = document.createElement('button');
        delBtn.className = 'icon-btn delete-btn';
        delBtn.title = 'Delete line';
        delBtn.textContent = '🗑️';
        delBtn.onclick = () => window.deleteBillLine(line.id);
        
        tdActions.appendChild(editBtn);
        tdActions.appendChild(delBtn);
        
        tr.appendChild(tdName);
        tr.appendChild(tdQty);
        tr.appendChild(tdUnit);
        tr.appendChild(tdSub);
        tr.appendChild(tdActions);
        
        billRowsBody.appendChild(tr);
      });
    }
  },

  printInvoice(printContainer, printData) {
    printContainer.innerHTML = '';
    
    const wrapper = document.createElement('div');
    wrapper.style.padding = '0.4in';
    wrapper.style.fontFamily = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
    wrapper.style.maxWidth = '100%';
    wrapper.style.background = 'white';
    wrapper.style.color = '#0a2e4a';
    
    // Header
    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.marginBottom = '1.5rem';
    header.style.borderBottom = '2px solid #0a2e4a';
    header.style.paddingBottom = '1rem';
    
    const logoTitleWrap = document.createElement('div');
    logoTitleWrap.style.display = 'flex';
    logoTitleWrap.style.alignItems = 'center';
    logoTitleWrap.style.gap = '10px';
    
    const logoImg = document.createElement('img');
    if (printData.bizLogo) {
      logoImg.src = printData.bizLogo;
      logoImg.style.maxHeight = '60px';
      logoImg.style.maxWidth = '160px';
      logoImg.style.objectFit = 'contain';
      logoImg.style.marginRight = '12px';
      logoImg.style.verticalAlign = 'middle';
    } else {
      logoImg.src = 'icons/APP_ICON.png';
      logoImg.width = 40;
      logoImg.height = 40;
      logoImg.style.marginRight = '10px';
      logoImg.style.verticalAlign = 'middle';
      logoImg.style.borderRadius = '8px';
    }
    
    const titleTexts = document.createElement('div');
    const h1 = document.createElement('h1');
    h1.style.fontSize = '2.1rem';
    h1.style.fontWeight = '800';
    h1.style.margin = '0';
    h1.style.color = '#0a2e4a';
    h1.style.lineHeight = '1.1';
    h1.textContent = printData.bizName;
    
    const pContact = document.createElement('p');
    pContact.style.margin = '3px 0 0 0';
    pContact.style.color = '#3a5e7a';
    pContact.style.fontSize = '0.9rem';
    pContact.style.fontWeight = '500';
    pContact.textContent = printData.bizContact;
    
    titleTexts.appendChild(h1);
    titleTexts.appendChild(pContact);
    logoTitleWrap.appendChild(logoImg);
    logoTitleWrap.appendChild(titleTexts);
    
    const billNoWrap = document.createElement('div');
    billNoWrap.style.textAlign = 'right';
    const billNoBadge = document.createElement('div');
    billNoBadge.style.background = '#e9f1f9';
    billNoBadge.style.padding = '0.5rem 1.2rem';
    billNoBadge.style.borderRadius = '60px';
    billNoBadge.style.fontWeight = '700';
    billNoBadge.style.fontSize = '0.9rem';
    billNoBadge.style.display = 'inline-block';
    billNoBadge.textContent = `Bill NO. ${printData.billInfo.full}`;
    billNoWrap.appendChild(billNoBadge);
    
    header.appendChild(logoTitleWrap);
    header.appendChild(billNoWrap);
    
    // Middle section
    const middle = document.createElement('div');
    middle.style.display = 'flex';
    middle.style.justifyContent = 'space-between';
    middle.style.margin = '1.5rem 0 2rem 0';
    
    const billTo = document.createElement('div');
    const lblBillTo = document.createElement('span');
    lblBillTo.style.fontSize = '0.8rem';
    lblBillTo.style.color = '#4f6f8f';
    lblBillTo.style.textTransform = 'uppercase';
    lblBillTo.style.letterSpacing = '1px';
    lblBillTo.textContent = 'Bill To';
    const pName = document.createElement('p');
    pName.style.fontSize = '1.2rem';
    pName.style.fontWeight = '700';
    pName.style.margin = '0.3rem 0 0 0';
    pName.textContent = printData.clientName;
    
    billTo.appendChild(lblBillTo);
    billTo.appendChild(pName);
    
    if (printData.clientAddress || printData.clientFaculty || printData.clientDepartment) {
      const details = document.createElement('div');
      details.style.marginTop = '0.3rem';
      if (printData.clientAddress) {
        const p = document.createElement('p');
        p.style.margin = '0.1rem 0';
        p.style.color = '#2c4e6b';
        p.style.fontSize = '0.9rem';
        p.textContent = `📍 ${printData.clientAddress}`;
        details.appendChild(p);
      }
      if (printData.clientFaculty) {
        const p = document.createElement('p');
        p.style.margin = '0.1rem 0';
        p.style.color = '#2c4e6b';
        p.style.fontSize = '0.9rem';
        p.textContent = `🏢 Company/Org: ${printData.clientFaculty}`;
        details.appendChild(p);
      }
      if (printData.clientDepartment) {
        const p = document.createElement('p');
        p.style.margin = '0.1rem 0';
        p.style.color = '#2c4e6b';
        p.style.fontSize = '0.9rem';
        p.textContent = `📂 Dept/Group: ${printData.clientDepartment}`;
        details.appendChild(p);
      }
      billTo.appendChild(details);
    }
    
    const dateSection = document.createElement('div');
    dateSection.style.textAlign = 'right';
    const lblDate = document.createElement('span');
    lblDate.style.fontSize = '0.8rem';
    lblDate.style.color = '#4f6f8f';
    lblDate.style.textTransform = 'uppercase';
    lblDate.style.letterSpacing = '1px';
    lblDate.textContent = 'Date';
    const pDate = document.createElement('p');
    pDate.style.fontSize = '1.2rem';
    pDate.style.fontWeight = '700';
    pDate.style.margin = '0.3rem 0 0 0';
    pDate.textContent = printData.dateStr;
    dateSection.appendChild(lblDate);
    dateSection.appendChild(pDate);
    
    middle.appendChild(billTo);
    middle.appendChild(dateSection);
    
    // Billing Period
    const period = document.createElement('div');
    period.style.background = '#f2f6fc';
    period.style.padding = '0.8rem 1rem';
    period.style.borderRadius = '12px';
    period.style.marginBottom = '1.5rem';
    const spanPeriod = document.createElement('span');
    spanPeriod.style.fontWeight = '600';
    spanPeriod.style.color = '#0a2e4a';
    spanPeriod.textContent = `📅 Billing Period: ${printData.periodText} (${printData.currentMonths} month${printData.currentMonths > 1 ? 's' : ''})`;
    period.appendChild(spanPeriod);
    
    // Table
    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.style.margin = '1.5rem 0';
    
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');
    trHead.style.background = '#f2f6fc';
    trHead.style.borderRadius = '12px';
    const ths = [
      { text: 'Item / Description', align: 'left' },
      { text: 'Qty', align: 'right' },
      { text: `Unit (${printData.currency})`, align: 'right' },
      { text: `Subtotal (${printData.currency})`, align: 'right' }
    ];
    ths.forEach(thData => {
      const th = document.createElement('th');
      th.style.padding = '12px 8px';
      th.style.textAlign = thData.align;
      th.style.color = '#1f4865';
      th.style.fontWeight = '700';
      th.textContent = thData.text;
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);
    
    const tbody = document.createElement('tbody');
    printData.billLines.forEach(l => {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td');
      td1.style.padding = '8px 0';
      td1.style.borderBottom = '1px solid #e0e7ef';
      td1.style.textAlign = 'left';
      td1.textContent = l.itemName;
      
      const td2 = document.createElement('td');
      td2.style.padding = '8px 0';
      td2.style.borderBottom = '1px solid #e0e7ef';
      td2.style.textAlign = 'right';
      td2.textContent = l.quantity.toFixed(2);
      
      const td3 = document.createElement('td');
      td3.style.padding = '8px 0';
      td3.style.borderBottom = '1px solid #e0e7ef';
      td3.style.textAlign = 'right';
      td3.textContent = `${printData.currency}${l.unitPrice.toFixed(2)}`;
      
      const td4 = document.createElement('td');
      td4.style.padding = '8px 0';
      td4.style.borderBottom = '1px solid #e0e7ef';
      td4.style.textAlign = 'right';
      td4.textContent = `${printData.currency}${l.subtotal.toFixed(2)}`;
      
      tr.appendChild(td1);
      tr.appendChild(td2);
      tr.appendChild(td3);
      tr.appendChild(td4);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    
    // Totals
    const totalsWrapper = document.createElement('div');
    totalsWrapper.style.display = 'flex';
    totalsWrapper.style.justifyContent = 'flex-end';
    totalsWrapper.style.marginTop = '2rem';
    
    const totalsBox = document.createElement('div');
    totalsBox.style.width = '300px';
    
    const makeRow = (label, val, isBoldLabel, isFinal) => {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.padding = isFinal ? '1rem 0 0.5rem 0' : '0.6rem 0';
      if (isFinal) {
        row.style.borderTop = '2px solid #0a2e4a';
        row.style.marginTop = '0.4rem';
      }
      const span1 = document.createElement('span');
      span1.style.color = isFinal ? '#0a2e4a' : '#1f4865';
      if (isBoldLabel || isFinal) span1.style.fontWeight = isFinal ? '800' : '600';
      if (isFinal) span1.style.fontSize = '1.3rem';
      span1.textContent = label;
      
      const span2 = document.createElement('span');
      span2.style.fontWeight = isFinal ? '900' : (isBoldLabel ? '800' : '700');
      if (isFinal) span2.style.fontSize = '1.5rem';
      if (isFinal) span2.style.color = '#0a2e4a';
      span2.textContent = val;
      
      row.appendChild(span1);
      row.appendChild(span2);
      return row;
    };
    
    totalsBox.appendChild(makeRow('Subtotal:', `${printData.currency}${printData.monthlySum.toFixed(2)}`, false, false));
    if (printData.applyMultiplier !== false && printData.currentMonths > 0) {
      totalsBox.appendChild(makeRow('Month Multiplier:', `× ${printData.currentMonths}`, false, false));
    }
    
    const totalRow = makeRow(`TOTAL ${printData.includeVAT ? 'BEFORE VAT' : ''}:`, `${printData.currency}${printData.totalBeforeVat.toFixed(2)}`, true, false);
    totalRow.style.borderBottom = '1px solid #ccdbe8';
    totalsBox.appendChild(totalRow);
    
    if (printData.includeVAT) {
      totalsBox.appendChild(makeRow('➕ VAT (7.5%):', `${printData.currency}${printData.vatAmount.toFixed(2)}`, true, false));
    }
    
    totalsBox.appendChild(makeRow('FINAL TOTAL', `${printData.currency}${printData.finalTotal.toFixed(2)}`, false, true));
    
    // Prepared by
    const preparedByBox = document.createElement('div');
    preparedByBox.style.marginTop = '2rem';
    preparedByBox.style.paddingTop = '1rem';
    preparedByBox.style.borderTop = '1px dashed #ccdbe8';
    
    const flexPrep = document.createElement('div');
    flexPrep.style.display = 'flex';
    flexPrep.style.justifyContent = 'space-between';
    
    const lblPrep = document.createElement('span');
    lblPrep.style.color = '#1f4865';
    lblPrep.style.fontWeight = '600';
    lblPrep.textContent = 'Prepared by:';
    
    const valPrep = document.createElement('span');
    valPrep.style.fontWeight = '600';
    valPrep.style.borderBottom = '1px solid #0a2e4a';
    valPrep.style.minWidth = '200px';
    valPrep.style.textAlign = 'center';
    valPrep.style.paddingBottom = '0.2rem';
    valPrep.textContent = printData.preparedBy;
    
    flexPrep.appendChild(lblPrep);
    flexPrep.appendChild(valPrep);
    preparedByBox.appendChild(flexPrep);
    totalsBox.appendChild(preparedByBox);
    totalsWrapper.appendChild(totalsBox);
    
    // Footer
    const footer = document.createElement('div');
    footer.style.marginTop = '2.5rem';
    footer.style.paddingTop = '1rem';
    footer.style.borderTop = '2px dashed #cbdae5';
    footer.style.textAlign = 'center';
    footer.style.color = '#4f6f8f';
    footer.style.fontSize = '0.8rem';
    
    const p1 = document.createElement('p');
    p1.style.margin = '0';
    p1.textContent = `${printData.includeVAT ? 'VAT 7.5% included' : 'VAT 7.5% excluded'} – thank you for your business!`;
    const p2 = document.createElement('p');
    p2.style.margin = '0.3rem 0 0 0';
    p2.textContent = `⚡ ${printData.bizName}`;
    footer.appendChild(p1);
    footer.appendChild(p2);
    
    // Assemble
    wrapper.appendChild(header);
    wrapper.appendChild(middle);
    wrapper.appendChild(period);
    wrapper.appendChild(table);
    wrapper.appendChild(totalsWrapper);
    wrapper.appendChild(footer);
    
    printContainer.appendChild(wrapper);
  }
};

window.EquiBillRender = Render;
