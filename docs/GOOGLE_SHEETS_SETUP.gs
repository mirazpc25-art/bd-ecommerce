/**
 * Digital Point - Google Sheets order receiver + admin order manager
 *
 * Setup:
 * 1. Open the Google Sheet > Extensions > Apps Script.
 * 2. Replace the editor contents with this complete file and Save.
 * 3. Project Settings > Script Properties: ORDER_API_SECRET = same secret as Cloudflare.
 * 4. Deploy > Manage deployments > Edit > New version > Deploy.
 *    Execute as: Me. Who has access: Anyone.
 * 5. Keep GOOGLE_APPS_SCRIPT_URL and ORDER_API_SECRET only in Cloudflare secrets.
 */
function doPost(e) {
  var payload;
  try {
    payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return output({ success: false, message: "Invalid JSON" });
  }

  var expectedKey = PropertiesService.getScriptProperties().getProperty("ORDER_API_SECRET");
  if (!expectedKey || !payload.apiKey || payload.apiKey !== expectedKey) {
    return output({ success: false, message: "Unauthorized" });
  }

  if (payload.action === "createOrder") return createOrder(payload.order);
  if (payload.action === "getOrderRequest") return getOrderRequest(payload.orderId, payload.requestSignature);
  if (payload.action === "listOrders") return listOrders();
  if (payload.action === "lookupPublicOrder") return lookupPublicOrder(payload.orderId, payload.phone);
  if (payload.action === "getDeliverySettings") return getDeliverySettings();
  if (payload.action === "updateDeliverySettings") return updateDeliverySettings(payload.settings);
  if (payload.action === "updateOrderStatus") return updateOrderStatus(payload.orderId, payload.status);
  if (payload.action === "updateOrderMeta") return updateOrderMeta(payload.orderId, payload.paymentStatus, payload.adminNote);
  if (payload.action === "getCustomerByPhone") return getCustomerByPhone(payload.phone);
  if (payload.action === "createCustomer") return createCustomer(payload.customer);
  if (payload.action === "updateCustomer") return updateCustomer(payload.customerId, payload.profile);
  if (payload.action === "updateCustomerPassword") return updateCustomerPassword(payload.customerId, payload.salt, payload.passwordHash);
  if (payload.action === "listCustomerOrders") return listCustomerOrders(payload.customerId);
  if (payload.action === "listCustomers") return listCustomers();
  if (payload.action === "logAdminActivity") return logAdminActivity(payload.entry);
  if (payload.action === "listAdminActivity") return listAdminActivity();
  if (payload.action === "createReview") return createReview(payload.review);
  if (payload.action === "listReviews") return listReviews(false);
  if (payload.action === "listApprovedReviews") return listReviews(true);
  if (payload.action === "moderateReview") return moderateReview(payload.reviewId, payload.status);
  if (payload.action === "logInventoryMovement") return logInventoryMovement(payload.entry);
  if (payload.action === "listInventoryMovements") return listInventoryMovements();
  if (payload.action === "addExpense") return addExpense(payload.expense);
  if (payload.action === "listExpenses") return listExpenses();
  return output({ success: false, message: "Invalid action" });
}


function getOrderRequest(orderId, requestSignature) {
  try {
    orderId = String(orderId || "").trim();
    requestSignature = String(requestSignature || "");
    if (!orderId || !requestSignature) return output({ success: false, message: "Invalid order request" });
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss && ss.getSheetByName("Orders");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: true, exists: false, matches: false });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(orderId).matchEntireCell(true).findNext();
    if (!finder) return output({ success: true, exists: false, matches: false });
    var stored = String(sheet.getRange(finder.getRow(), 26).getValue() || "");
    return output({ success: true, exists: true, matches: Boolean(stored && stored === requestSignature), legacy: !stored });
  } catch (err) {
    return output({ success: false, message: "Could not verify order request" });
  }
}

function createOrder(order) {
  var lock = LockService.getScriptLock();
  try {
    if (!order || !order.orderId || !order.customer || !Array.isArray(order.items) || order.items.length < 1) {
      return output({ success: false, message: "Incomplete order" });
    }
    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return output({ success: false, message: "Spreadsheet not connected" });

    var orders = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
    var orderItems = ss.getSheetByName("Order Items") || ss.insertSheet("Order Items");
    var orderHeaders = ["Order ID", "Created At", "Status", "Cart Type", "Customer Name", "Phone", "Email", "District", "Area", "Address", "Delivery Area", "Payment Method", "Subtotal", "Delivery Fee", "Total", "Note", "Customer ID", "Payment Reference", "Payment Status", "Admin Note", "Alternative Phone", "Discount Total", "Delivery Estimate", "Delivery Method", "Stock Reserved", "Request Signature", "Coupon Code", "Coupon Discount", "Bundle Discount"];
    var itemHeaders = ["Order ID", "Item ID", "Item Name", "Unit Price", "Quantity", "Line Total", "Purchase Price", "Item Type"];
    if (orders.getMaxColumns() < orderHeaders.length) orders.insertColumnsAfter(orders.getMaxColumns(), orderHeaders.length - orders.getMaxColumns());
    if (orders.getLastRow() === 0) orders.appendRow(orderHeaders);
    else if (orders.getRange(1, 17).getValue() !== "Customer ID") orders.getRange(1, 17).setValue("Customer ID");
    if (orders.getRange(1, 18).getValue() !== "Payment Reference") orders.getRange(1, 18).setValue("Payment Reference");
    if (orders.getRange(1, 19).getValue() !== "Payment Status") orders.getRange(1, 19).setValue("Payment Status");
    if (orders.getRange(1, 20).getValue() !== "Admin Note") orders.getRange(1, 20).setValue("Admin Note");
    if (orders.getRange(1, 21).getValue() !== "Alternative Phone") orders.getRange(1, 21).setValue("Alternative Phone");
    if (orders.getRange(1, 22).getValue() !== "Discount Total") orders.getRange(1, 22).setValue("Discount Total");
    if (orders.getRange(1, 23).getValue() !== "Delivery Estimate") orders.getRange(1, 23).setValue("Delivery Estimate");
    if (orders.getRange(1, 24).getValue() !== "Delivery Method") orders.getRange(1, 24).setValue("Delivery Method");
    if (orders.getRange(1, 25).getValue() !== "Stock Reserved") orders.getRange(1, 25).setValue("Stock Reserved");
    if (orders.getRange(1, 26).getValue() !== "Request Signature") orders.getRange(1, 26).setValue("Request Signature");
    if (orders.getRange(1, 27).getValue() !== "Coupon Code") orders.getRange(1, 27).setValue("Coupon Code");
    if (orders.getRange(1, 28).getValue() !== "Coupon Discount") orders.getRange(1, 28).setValue("Coupon Discount");
    if (orders.getRange(1, 29).getValue() !== "Bundle Discount") orders.getRange(1, 29).setValue("Bundle Discount");
    if (orderItems.getLastRow() === 0) orderItems.appendRow(itemHeaders);
    else if (orderItems.getRange(1, 7).getValue() !== "Purchase Price") orderItems.getRange(1, 7).setValue("Purchase Price");
    if (orderItems.getRange(1, 8).getValue() !== "Item Type") orderItems.getRange(1, 8).setValue("Item Type");

    var existing = orders.createTextFinder(String(order.orderId)).matchEntireCell(true).findNext();
    if (existing) {
      var storedSignature = String(orders.getRange(existing.getRow(), 26).getValue() || "");
      if (storedSignature && storedSignature === String(order.requestSignature || "")) return output({ success: true, duplicate: true, orderId: order.orderId });
      return output({ success: false, message: "Duplicate order request does not match the original order." });
    }

    orders.appendRow([
      order.orderId, order.createdAt, "Pending", order.cartType,
      order.customer.name, order.customer.phone, order.customer.email || "",
      order.customer.district || "", order.customer.area || "", order.customer.address,
      order.deliveryArea, order.paymentMethod || "COD", order.subtotal, Number(order.deliveryFee) || 0, order.total, order.note || "", order.customerId || "", order.paymentReference || "",
      order.paymentMethod === "COD" ? "Unpaid" : "Pending Verification", "", order.customer.alternativePhone || "", Number(order.discountTotal) || 0, order.deliveryEstimate || "", order.deliveryMethod || (order.cartType === "product" ? "Courier" : "Service fulfillment"), order.stockReserved === true, String(order.requestSignature || "")
    ]);

    var rows = order.items.map(function(item) {
      return [order.orderId, item.id, nameText(item.name), item.price, item.quantity, item.lineTotal, item.purchasePrice === undefined || item.purchasePrice === null || item.purchasePrice === "" ? "" : Number(item.purchasePrice), item.itemType || (order.cartType === "service" ? "service" : "product")];
    });
    orderItems.getRange(orderItems.getLastRow() + 1, 1, rows.length, itemHeaders.length).setValues(rows);
    return output({ success: true, orderId: order.orderId });
  } catch (err) {
    return output({ success: false, message: "Could not save order" });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}


function reviewsSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Reviews") || ss.insertSheet("Reviews");
  var headers = ["Review ID", "Product ID", "Customer Name", "Rating", "Review", "Status", "Created At", "Moderated At"];
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  return sheet;
}

function createReview(review) {
  var lock = LockService.getScriptLock();
  try {
    if (!review) return output({ success: false, message: "Review data required" });
    var name = String(review.name || "").trim().slice(0, 60);
    var productId = String(review.productId || "").trim().slice(0, 100);
    var text = String(review.text || "").trim().slice(0, 800);
    var rating = Number(review.rating);
    if (!name || !productId || text.length < 5 || !Number.isInteger(rating) || rating < 1 || rating > 5) return output({ success: false, message: "Invalid review details" });
    lock.waitLock(20000);
    var sheet = reviewsSheet();
    var id = Utilities.getUuid();
    sheet.appendRow([id, productId, name, rating, text, "pending", new Date(), ""]);
    return output({ success: true, message: "রিভিউ জমা হয়েছে। অনুমোদনের পর প্রকাশিত হবে।" });
  } catch (err) { return output({ success: false, message: "রিভিউ জমা করা যায়নি।" }); }
  finally { try { lock.releaseLock(); } catch (ignored) {} }
}

function listReviews(approvedOnly) {
  try {
    var sheet = reviewsSheet();
    if (sheet.getLastRow() < 2) return output({ success: true, reviews: [] });
    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 8).getValues();
    var reviews = rows.map(function(row) {
      return { id: String(row[0]), productId: String(row[1]), name: String(row[2]), rating: Number(row[3]) || 0,
        text: String(row[4]), status: String(row[5] || "pending"), createdAt: dateValue(row[6]), moderatedAt: dateValue(row[7]) };
    }).filter(function(review) { return !approvedOnly || review.status === "approved"; });
    return output({ success: true, reviews: reviews.slice(-500).reverse() });
  } catch (err) { return output({ success: false, message: "রিভিউ লোড করা যায়নি।" }); }
}

function moderateReview(reviewId, status) {
  var lock = LockService.getScriptLock();
  try {
    if (!reviewId || ["approved", "rejected"].indexOf(status) === -1) return output({ success: false, message: "Invalid review status" });
    lock.waitLock(20000);
    var sheet = reviewsSheet();
    if (sheet.getLastRow() < 2) return output({ success: false, message: "Review not found" });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(String(reviewId)).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "Review not found" });
    sheet.getRange(finder.getRow(), 6, 1, 2).setValues([[status, new Date()]]);
    return listReviews(false);
  } catch (err) { return output({ success: false, message: "Review status update failed" }); }
  finally { try { lock.releaseLock(); } catch (ignored) {} }
}

function getDeliverySettings() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty("DELIVERY_SETTINGS");
    var settings = raw ? JSON.parse(raw) : { insideDhaka: 0, outsideDhaka: 0 };
    return output({ success: true, settings: normalizeDeliverySettings(settings) });
  } catch (err) {
    return output({ success: false, message: "Could not read delivery settings" });
  }
}

function updateDeliverySettings(settings) {
  try {
    var normalized = normalizeDeliverySettings(settings);
    if (!normalized) return output({ success: false, message: "Invalid delivery fees" });
    PropertiesService.getScriptProperties().setProperty("DELIVERY_SETTINGS", JSON.stringify(normalized));
    return output({ success: true, settings: normalized });
  } catch (err) {
    return output({ success: false, message: "Could not save delivery settings" });
  }
}

function normalizeDeliverySettings(settings) {
  if (!settings || typeof settings !== "object") return null;
  var inside = Number(settings.insideDhaka);
  var outside = Number(settings.outsideDhaka);
  if (!Number.isFinite(inside) || !Number.isFinite(outside) ||
      inside < 0 || outside < 0 || inside > 100000 || outside > 100000) return null;
  return { insideDhaka: Math.round(inside), outsideDhaka: Math.round(outside) };
}

function listOrders() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return output({ success: false, message: "Spreadsheet not connected" });
    var ordersSheet = ss.getSheetByName("Orders");
    if (!ordersSheet || ordersSheet.getLastRow() < 2) return output({ success: true, orders: [] });

    if (ordersSheet.getMaxColumns() < 29) ordersSheet.insertColumnsAfter(ordersSheet.getMaxColumns(), 29 - ordersSheet.getMaxColumns());
    var orderRows = ordersSheet.getRange(2, 1, ordersSheet.getLastRow() - 1, 29).getValues();
    var itemSheet = ss.getSheetByName("Order Items");
    var itemRows = itemSheet && itemSheet.getLastRow() > 1
      ? itemSheet.getRange(2, 1, itemSheet.getLastRow() - 1, 8).getValues() : [];
    var itemsByOrder = {};
    var cartTypeByOrder = {};
    orderRows.forEach(function(row) { cartTypeByOrder[String(row[0])] = String(row[3] || "product"); });
    itemRows.forEach(function(row) {
      var key = String(row[0]);
      if (!itemsByOrder[key]) itemsByOrder[key] = [];
      itemsByOrder[key].push({
        id: String(row[1]), name: String(row[2]), price: Number(row[3]) || 0,
        quantity: Number(row[4]) || 0, lineTotal: Number(row[5]) || 0,
        purchasePrice: row[6] === "" || row[6] === null || row[6] === undefined ? null : Number(row[6]),
        itemType: String(row[7] || (cartTypeByOrder[key] === "service" ? "service" : "product"))
      });
    });

    var orders = orderRows.map(function(row) {
      var id = String(row[0]);
      return {
        orderId: id,
        createdAt: dateValue(row[1]),
        status: String(row[2] || "Pending"),
        cartType: String(row[3] || "product"),
        customer: {
          name: String(row[4] || ""), phone: String(row[5] || ""),
          email: String(row[6] || ""), district: String(row[7] || ""),
          area: String(row[8] || ""), address: String(row[9] || "")
        },
        deliveryArea: String(row[10] || ""),
        paymentMethod: String(row[11] || "COD"),
        paymentReference: String(row[17] || ""),
        paymentStatus: String(row[18] || (String(row[11] || "COD") === "COD" ? "Unpaid" : "Pending Verification")),
        adminNote: String(row[19] || ""),
        subtotal: Number(row[12]) || 0,
        deliveryFee: row[13] === "" ? null : Number(row[13]),
        total: Number(row[14]) || 0,
        note: String(row[15] || ""),
        customerId: String(row[16] || ""),
        alternativePhone: String(row[20] || ""), discountTotal: Number(row[21]) || 0,
        deliveryEstimate: String(row[22] || ""), deliveryMethod: String(row[23] || ""), stockReserved: row[24] === true || String(row[24]).toUpperCase() === "TRUE",
        couponCode: String(row[26] || ""), couponDiscount: Number(row[27]) || 0, bundleDiscount: Number(row[28]) || 0,
        items: itemsByOrder[id] || []
      };
    }).reverse();
    return output({ success: true, orders: orders });
  } catch (err) {
    return output({ success: false, message: "Could not read orders" });
  }
}

function updateOrderMeta(orderId, paymentStatus, adminNote) {
  var lock = LockService.getScriptLock();
  try {
    if (!orderId) return output({ success: false, message: "Order ID required" });
    if (paymentStatus !== undefined && ["Unpaid", "Pending Verification", "Paid", "Refunded"].indexOf(paymentStatus) === -1) return output({ success: false, message: "Invalid payment status" });
    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss && ss.getSheetByName("Orders");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: false, message: "Order not found" });
    if (sheet.getRange(1, 19).getValue() !== "Payment Status") sheet.getRange(1, 19).setValue("Payment Status");
    if (sheet.getRange(1, 20).getValue() !== "Admin Note") sheet.getRange(1, 20).setValue("Admin Note");
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(String(orderId)).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "Order not found" });
    var row = finder.getRow();
    if (paymentStatus !== undefined) sheet.getRange(row, 19).setValue(paymentStatus);
    if (adminNote !== undefined) sheet.getRange(row, 20).setValue(String(adminNote).slice(0, 2000));
    return output({ success: true, order: { orderId: String(orderId), paymentStatus: String(sheet.getRange(row, 19).getValue() || "Unpaid"), adminNote: String(sheet.getRange(row, 20).getValue() || "") } });
  } catch (err) { return output({ success: false, message: "Could not update order details" }); }
  finally { try { lock.releaseLock(); } catch (ignored) {} }
}

function updateOrderStatus(orderId, status) {
  var allowed = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
  var lock = LockService.getScriptLock();
  try {
    if (!orderId || allowed.indexOf(status) === -1) return output({ success: false, message: "Invalid order status" });
    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss && ss.getSheetByName("Orders");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: false, message: "Order not found" });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
      .createTextFinder(String(orderId)).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "Order not found" });
    sheet.getRange(finder.getRow(), 3).setValue(status);
    if (["Confirmed", "Processing", "Shipped", "Delivered"].indexOf(status) === -1 && sheet.getLastColumn() >= 25) {
      sheet.getRange(finder.getRow(), 25).setValue(false);
    }
    return output({ success: true, orderId: String(orderId), status: status });
  } catch (err) {
    return output({ success: false, message: "Could not update order" });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}


function getCustomerByPhone(phone) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Customers");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: true, customer: null });
    var normalized = String(phone || "").replace(/[\s-]/g, "");
    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 10).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][2]) === normalized) {
        return output({ success: true, customer: {
          customerId: String(rows[i][0]), name: String(rows[i][1]), phone: String(rows[i][2]),
          email: String(rows[i][3] || ""), district: String(rows[i][4] || ""),
          area: String(rows[i][5] || ""), address: String(rows[i][6] || ""),
          salt: String(rows[i][7]), passwordHash: String(rows[i][8])
        }});
      }
    }
    return output({ success: true, customer: null });
  } catch (err) { return output({ success: false, message: "Could not find customer" }); }
}

function createCustomer(customer) {
  var lock = LockService.getScriptLock();
  try {
    if (!customer || !customer.name || !customer.phone || !customer.salt || !customer.passwordHash) {
      return output({ success: false, message: "Incomplete customer" });
    }
    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Customers") || ss.insertSheet("Customers");
    sheet.getRange("C:C").setNumberFormat("@");
    var headers = ["Customer ID", "Name", "Phone", "Email", "District", "Area", "Address", "Salt", "Password Hash", "Created At"];
    if (sheet.getLastRow() === 0) sheet.appendRow(headers);
    var phone = String(customer.phone).replace(/[\s-]/g, "");
    if (sheet.getLastRow() > 1) {
      var phones = sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues();
      if (phones.some(function(row) { return String(row[0]) === phone; })) {
        return output({ success: true, customer: null });
      }
    }
    var id = Utilities.getUuid();
    sheet.appendRow([id, String(customer.name).slice(0,120), phone, String(customer.email || "").slice(0,160),
      String(customer.district || "").slice(0,100), String(customer.area || "").slice(0,120),
      String(customer.address || "").slice(0,500), String(customer.salt), String(customer.passwordHash), new Date()]);
    return output({ success: true, customer: { customerId: id, name: customer.name, phone: phone,
      email: customer.email || "", district: customer.district || "", area: customer.area || "", address: customer.address || "" }});
  } catch (err) { return output({ success: false, message: "Could not create customer" }); }
  finally { try { lock.releaseLock(); } catch (ignored) {} }
}

function updateCustomer(customerId, profile) {
  try {
    if (!customerId || !profile || !String(profile.name || "").trim()) return output({ success: false, message: "Invalid profile" });
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Customers");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: false, message: "Customer not found" });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(String(customerId)).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "Customer not found" });
    var row = finder.getRow();
    var values = [String(profile.name).trim().slice(0,120), String(profile.email || "").trim().slice(0,160),
      String(profile.district || "").trim().slice(0,100), String(profile.area || "").trim().slice(0,120),
      String(profile.address || "").trim().slice(0,500)];
    sheet.getRange(row, 2).setValue(values[0]);
    sheet.getRange(row, 4, 1, 4).setValues([[values[1], values[2], values[3], values[4]]]);
    return output({ success: true, customer: { customerId: String(customerId), name: values[0], phone: String(sheet.getRange(row,3).getValue()), email: values[1], district: values[2], area: values[3], address: values[4] }});
  } catch (err) { return output({ success: false, message: "Could not update customer" }); }
}


function updateCustomerPassword(customerId, salt, passwordHash) {
  try {
    if (!customerId || !salt || !passwordHash) return output({ success: false, message: "Invalid password update" });
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Customers");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: false, message: "Customer not found" });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(String(customerId)).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "Customer not found" });
    sheet.getRange(finder.getRow(), 8, 1, 2).setValues([[String(salt), String(passwordHash)]]);
    return output({ success: true });
  } catch (err) { return output({ success: false, message: "Could not update password" }); }
}

function listCustomerOrders(customerId) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var ordersSheet = ss.getSheetByName("Orders");
    if (!ordersSheet || ordersSheet.getLastRow() < 2) return output({ success: true, orders: [] });
    var rows = ordersSheet.getRange(2, 1, ordersSheet.getLastRow() - 1, 18).getValues();
    var itemSheet = ss.getSheetByName("Order Items");
    var itemRows = itemSheet && itemSheet.getLastRow() > 1 ? itemSheet.getRange(2,1,itemSheet.getLastRow()-1,8).getValues() : [];
    var orders = [];
    rows.forEach(function(row) {
      if (String(row[16] || "") !== String(customerId)) return;
      var id = String(row[0]);
      var items = itemRows.filter(function(item) { return String(item[0]) === id; }).map(function(item) {
        return { id: String(item[1]), name: String(item[2]), price: Number(item[3]) || 0,
          quantity: Number(item[4]) || 0, lineTotal: Number(item[5]) || 0, itemType: String(item[7] || (String(row[3] || "product") === "service" ? "service" : "product")) };
      });
      orders.push({ orderId: id, createdAt: dateValue(row[1]), status: String(row[2] || "Pending"),
        cartType: String(row[3] || "product"), subtotal: Number(row[12]) || 0,
        deliveryFee: Number(row[13]) || 0, total: Number(row[14]) || 0, items: items });
    });
    return output({ success: true, orders: orders.reverse() });
  } catch (err) { return output({ success: false, message: "Could not read customer orders" }); }
}

function listCustomers() {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Customers");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: true, customers: [] });
    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 10).getValues();
    var customers = rows.map(function(row) {
      return { customerId: String(row[0] || ""), name: String(row[1] || ""), phone: String(row[2] || ""),
        email: String(row[3] || ""), district: String(row[4] || ""), area: String(row[5] || ""),
        address: String(row[6] || ""), createdAt: dateValue(row[9]) };
    }).reverse();
    return output({ success: true, customers: customers });
  } catch (err) { return output({ success: false, message: "Could not list customers" }); }
}

function dateValue(value) {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : "";
}

function nameText(value) {
  if (value && typeof value === "object") return value.bn || value.en || JSON.stringify(value);
  return String(value || "");
}

function output(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}


function logAdminActivity(entry) {
  var lock = LockService.getScriptLock();
  try {
    if (!entry || !entry.action) return output({ success: false, message: "Invalid activity" });
    lock.waitLock(10000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Activity Log") || ss.insertSheet("Activity Log");
    if (sheet.getLastRow() === 0) sheet.appendRow(["Created At", "Action", "Details", "Reference"]);
    sheet.appendRow([entry.createdAt || new Date().toISOString(),
      String(entry.action).slice(0, 100), String(entry.details || "").slice(0, 500),
      String(entry.reference || "").slice(0, 120)]);
    return output({ success: true });
  } catch (err) { return output({ success: false, message: "Could not write activity" }); }
  finally { try { lock.releaseLock(); } catch (ignored) {} }
}

function listAdminActivity() {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Activity Log");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: true, activities: [] });
    var count = Math.min(sheet.getLastRow() - 1, 200);
    var rows = sheet.getRange(sheet.getLastRow() - count + 1, 1, count, 4).getValues();
    var activities = rows.reverse().map(function(row, index) {
      return { id: String(sheet.getLastRow() - index), createdAt: dateValue(row[0]),
        action: String(row[1] || ""), details: String(row[2] || ""), reference: String(row[3] || "") };
    });
    return output({ success: true, activities: activities });
  } catch (err) { return output({ success: false, message: "Could not read activity" }); }
}


function logInventoryMovement(entry) {
  var lock = LockService.getScriptLock();
  try {
    if (!entry || !entry.productId || !entry.type || !entry.quantity) return output({ success: false, message: "Invalid inventory movement" });
    lock.waitLock(10000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Inventory Log") || ss.insertSheet("Inventory Log");
    if (sheet.getLastRow() === 0) sheet.appendRow(["Created At", "Product ID", "Product Name", "Movement Type", "Quantity", "Previous Stock", "New Stock", "Reference", "Note"]);
    var ref = String(entry.reference || "");
    if (ref && sheet.getLastRow() > 1) {
      var refs = sheet.getRange(2, 8, sheet.getLastRow() - 1, 1).getValues();
      if (refs.some(function(row) { return String(row[0]) === ref; })) return output({ success: true, duplicate: true });
    }
    sheet.appendRow([entry.createdAt || new Date().toISOString(), String(entry.productId), String(entry.productName || ""),
      String(entry.type), Number(entry.quantity), Number(entry.previousStock), Number(entry.newStock), ref, String(entry.note || "").slice(0, 300)]);
    return output({ success: true });
  } catch (err) { return output({ success: false, message: "Could not write inventory log" }); }
  finally { try { lock.releaseLock(); } catch (ignored) {} }
}

function listInventoryMovements() {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Inventory Log");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: true, movements: [] });
    var count = Math.min(sheet.getLastRow() - 1, 500);
    var rows = sheet.getRange(sheet.getLastRow() - count + 1, 1, count, 9).getValues().reverse();
    return output({ success: true, movements: rows.map(function(row, index) {
      return { id: String(index), createdAt: dateValue(row[0]), productId: String(row[1]), productName: String(row[2]),
        type: String(row[3]), quantity: Number(row[4]) || 0, previousStock: Number(row[5]) || 0,
        newStock: Number(row[6]) || 0, reference: String(row[7] || ""), note: String(row[8] || "") };
    }) });
  } catch (err) { return output({ success: false, message: "Could not list inventory log" }); }
}

/**
 * Public order lookup is allowed only when both the exact Order ID and
 * normalized checkout phone match. Never expose the full order list.
 */
function lookupPublicOrder(orderId, phone) {
  try {
    orderId = String(orderId || "").trim();
    var normalizedPhone = normalizeLookupPhone(phone);
    if (!/^DP-[A-Za-z0-9-]{8,70}$/.test(orderId) || !/^01[3-9][0-9]{8}$/.test(normalizedPhone)) {
      return output({ success: false, message: "অর্ডার পাওয়া যায়নি। Order ID ও ফোন নম্বর যাচাই করুন।" });
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss && ss.getSheetByName("Orders");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: false, message: "অর্ডার পাওয়া যায়নি।" });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(orderId).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "অর্ডার পাওয়া যায়নি।" });
    var row = sheet.getRange(finder.getRow(), 1, 1, 24).getValues()[0];
    if (normalizeLookupPhone(row[5]) !== normalizedPhone) return output({ success: false, message: "অর্ডার পাওয়া যায়নি। Order ID ও ফোন নম্বর যাচাই করুন।" });
    var itemSheet = ss.getSheetByName("Order Items");
    var items = [];
    if (itemSheet && itemSheet.getLastRow() > 1) {
      var rows = itemSheet.getRange(2, 1, itemSheet.getLastRow() - 1, 8).getValues();
      rows.forEach(function(item) {
        if (String(item[0]) === orderId) items.push({ id: String(item[1]), name: String(item[2]), price: Number(item[3]) || 0, quantity: Number(item[4]) || 0, lineTotal: Number(item[5]) || 0, itemType: String(item[7] || (String(row[3] || "product") === "service" ? "service" : "product")) });
      });
    }
    return output({ success: true, order: {
      orderId: String(row[0]), createdAt: dateValue(row[1]), status: String(row[2] || "Pending"),
      cartType: String(row[3] || "product"),
      customer: { name: String(row[4] || ""), phone: String(row[5] || ""), alternativePhone: String(row[20] || ""), district: String(row[7] || ""), area: String(row[8] || ""), address: String(row[9] || "") },
      paymentMethod: String(row[11] || "COD"), discountTotal: Number(row[21]) || 0, deliveryEstimate: String(row[22] || ""), deliveryMethod: String(row[23] || ""), subtotal: Number(row[12]) || 0,
      deliveryFee: Number(row[13]) || 0, total: Number(row[14]) || 0, items: items
    }});
  } catch (err) {
    return output({ success: false, message: "অর্ডারের তথ্য পাওয়া যায়নি।" });
  }
}
function normalizeLookupPhone(value) {
  var digits = String(value || "").replace(/[^0-9]/g, "");
  if (digits.indexOf("880") === 0) digits = "0" + digits.slice(3);
  return digits;
}

function addExpense(expense) {
  var lock = LockService.getScriptLock();
  try {
    if (!expense || !expense.expenseId || !String(expense.category || "").trim() || !(Number(expense.amount) > 0)) return output({success:false,message:"Invalid expense"});
    lock.waitLock(20000);
    var ss=SpreadsheetApp.getActiveSpreadsheet();
    var sheet=ss.getSheetByName("Expenses")||ss.insertSheet("Expenses");
    var headers=["Expense ID","Date","Category","Amount","Note","Created At"];
    if(sheet.getLastRow()===0) sheet.appendRow(headers);
    sheet.appendRow([String(expense.expenseId),String(expense.date||""),String(expense.category).slice(0,80),Number(expense.amount),String(expense.note||"").slice(0,500),expense.createdAt||new Date()]);
    return output({success:true,expense:expense});
  } catch(err){return output({success:false,message:"Could not save expense"});}
  finally{try{lock.releaseLock();}catch(ignored){}}
}
function listExpenses() {
  try {
    var ss=SpreadsheetApp.getActiveSpreadsheet();
    var sheet=ss&&ss.getSheetByName("Expenses");
    if(!sheet||sheet.getLastRow()<2)return output({success:true,expenses:[]});
    var rows=sheet.getRange(2,1,sheet.getLastRow()-1,6).getValues();
    var expenses=rows.map(function(r){return {expenseId:String(r[0]),date:dateValue(r[1]),category:String(r[2]),amount:Number(r[3])||0,note:String(r[4]||""),createdAt:dateValue(r[5])};}).reverse();
    return output({success:true,expenses:expenses});
  }catch(err){return output({success:false,message:"Could not read expenses"});}
}
