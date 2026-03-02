// Khởi tạo Supabase client
const supabaseUrl = "https://njwccfwtsqatyhfwdvhz.supabase.co";
const supabaseKey = "sb_publishable_7GGn9hgRin6n0a7syv4xgQ_9vAtw7YG";
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

// Trạng thái ứng dụng
let products = [];
let cart = [];

// DOM Elements
const productsBody = document.getElementById('products-body');
const cartBody = document.getElementById('cart-body');
const cartFooter = document.getElementById('cart-footer');
const cartTotal = document.getElementById('cart-total');
const checkoutBtn = document.getElementById('checkout-btn');
const addProductForm = document.getElementById('add-product-form');
const addProductMessage = document.getElementById('add-product-message');
const submitProductBtn = document.getElementById('submit-product-btn');

// Format tiền tệ VNĐ
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// Fetch dữ liệu từ Supabase
async function fetchProducts() {
    try {
        const { data, error } = await supabaseClient
            .from('sanpham')
            .select('*');
            
        if (error) throw error;
        
        products = data;
        renderProducts();
    } catch (error) {
        console.error('Lỗi khi tải sản phẩm:', error);
        productsBody.innerHTML = `<tr><td colspan="4" class="text-center" style="color: red;">Lỗi khi tải dữ liệu: ${error.message}</td></tr>`;
    }
}

// Hiển thị danh sách sản phẩm
function renderProducts() {
    if (products.length === 0) {
        productsBody.innerHTML = '<tr><td colspan="4" class="text-center">Không có sản phẩm nào</td></tr>';
        return;
    }

    productsBody.innerHTML = products.map(product => `
        <tr>
            <td>${product.ma_sp}</td>
            <td>${product.ten_sp}</td>
            <td class="font-bold text-blue">${formatCurrency(product.gia_tien)}</td>
            <td>
                <button class="btn btn-primary" onclick="addToCart('${product.id}')">Chọn mua</button>
            </td>
        </tr>
    `).join('');
}

// Thêm vào giỏ hàng
window.addToCart = function(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    renderCart();
};

// Xoá khỏi giỏ hàng
window.removeFromCart = function(productId) {
    cart = cart.filter(item => item.id !== productId);
    renderCart();
};

// Hiển thị giỏ hàng
function renderCart() {
    if (cart.length === 0) {
        cartBody.innerHTML = '<tr><td colspan="5" class="text-center">Giỏ hàng trống</td></tr>';
        cartFooter.style.display = 'none';
        checkoutBtn.style.display = 'none';
        return;
    }

    let total = 0;
    
    cartBody.innerHTML = cart.map(item => {
        const itemTotal = item.gia_tien * item.quantity;
        total += itemTotal;
        
        return `
            <tr>
                <td>${item.ten_sp}</td>
                <td>${formatCurrency(item.gia_tien)}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="font-bold text-blue">${formatCurrency(itemTotal)}</td>
                <td>
                    <button class="btn btn-danger" onclick="removeFromCart('${item.id}')">Xoá</button>
                </td>
            </tr>
        `;
    }).join('');

    cartTotal.textContent = formatCurrency(total);
    cartFooter.style.display = 'table-row-group';
    checkoutBtn.style.display = 'inline-block';
}

// Xử lý thanh toán
checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) return;
    
    alert('Thanh toán thành công! Cảm ơn bạn đã mua hàng.');
    cart = [];
    renderCart();
});

// Thêm sản phẩm mới
addProductForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const ma_sp = document.getElementById('ma_sp').value.trim();
    const ten_sp = document.getElementById('ten_sp').value.trim();
    const gia_tien = parseFloat(document.getElementById('gia_tien').value);
    
    if (!ma_sp || !ten_sp || isNaN(gia_tien) || gia_tien < 0) {
        showMessage('Vui lòng nhập đầy đủ và chính xác thông tin.', 'danger');
        return;
    }
    
    // Kiểm tra mã sản phẩm đã tồn tại chưa
    const isExist = products.some(p => p.ma_sp === ma_sp);
    if (isExist) {
        showMessage('Mã sản phẩm đã tồn tại!', 'danger');
        return;
    }
    
    submitProductBtn.disabled = true;
    submitProductBtn.textContent = 'Đang thêm...';
    
    try {
        const { data, error } = await supabaseClient
            .from('sanpham')
            .insert([
                { ma_sp, ten_sp, gia_tien }
            ])
            .select();
            
        if (error) throw error;
        
        // Cập nhật lại danh sách sản phẩm
        products.push(data[0]);
        renderProducts();
        
        // Reset form
        addProductForm.reset();
        showMessage('Thêm sản phẩm thành công!', 'success');
    } catch (error) {
        console.error('Lỗi khi thêm sản phẩm:', error);
        showMessage(`Lỗi: ${error.message}`, 'danger');
    } finally {
        submitProductBtn.disabled = false;
        submitProductBtn.textContent = 'Thêm sản phẩm';
    }
});

// Hiển thị thông báo khi thêm sản phẩm
function showMessage(msg, type) {
    addProductMessage.textContent = msg;
    addProductMessage.className = `text-${type}`;
    
    setTimeout(() => {
        addProductMessage.textContent = '';
        addProductMessage.className = '';
    }, 3000);
}

// Khởi chạy khi load trang
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetchProducts);
} else {
    fetchProducts();
}
