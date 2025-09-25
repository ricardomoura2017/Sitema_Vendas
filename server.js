// server.js
const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const app = express();
const port = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '20mb' }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ---- Banco de Dados SQLite ----
const db = new sqlite3.Database('./database.db');

db.serialize(() => {
  // Usuários
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT
  )`);

  // Produtos
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    code TEXT,
    price REAL,
    stock INTEGER,
    imgData TEXT
  )`);

  // Clientes
  db.run(`CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT,
    email TEXT,
    address TEXT
  )`);

  // Vendas - Adicionando campo status
  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clientId INTEGER,
    vendedorId INTEGER,
    payment TEXT,
    total REAL,
    commission REAL,
    date TEXT,
    status TEXT DEFAULT 'ativo',
    FOREIGN KEY(clientId) REFERENCES clients(id),
    FOREIGN KEY(vendedorId) REFERENCES users(id)
  )`);

  // Itens da venda
  db.run(`CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    saleId INTEGER,
    productId INTEGER,
    productName TEXT,
    qty INTEGER,
    price REAL,
    total REAL,
    FOREIGN KEY(saleId) REFERENCES sales(id),
    FOREIGN KEY(productId) REFERENCES products(id)
  )`);

  // Criar admin se não existir
  db.get('SELECT * FROM users WHERE email=?', ['admin'], (err,row)=>{
    if(!row){
      db.run('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)',['admin','admin','admin','admin']);
      console.log('Usuário admin criado: admin/admin');
    }
  });
});

// ---- LOGIN ----
app.post('/login', (req,res)=>{
  const { email,password } = req.body;
  db.get('SELECT * FROM users WHERE email=? AND password=?',[email,password],(err,row)=>{
    if(err) return res.status(500).json({error:err.message});
    if(!row) return res.status(401).json({error:'Login inválido'});
    res.json(row);
  });
});

// ---- USERS CRUD ----
app.get('/users',(req,res)=>{
  db.all('SELECT * FROM users',[],(err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(rows);
  });
});

app.get('/users/:id',(req,res)=>{
  db.get('SELECT * FROM users WHERE id=?',[req.params.id],(err,row)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(row);
  });
});

app.post('/users',(req,res)=>{
  const {name,email,password,role} = req.body;
  db.run('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)',[name,email,password,role],function(err){
    if(err) return res.status(500).json({error:err.message});
    res.json({id:this.lastID});
  });
});

app.put('/users/:id',(req,res)=>{
  const {name,email,password,role} = req.body;
  db.run('UPDATE users SET name=?,email=?,password=?,role=? WHERE id=?',[name,email,password,role,req.params.id],err=>{
    if(err) return res.status(500).json({error:err.message});
    res.json({success:true});
  });
});

app.delete('/users/:id',(req,res)=>{
  db.run('DELETE FROM users WHERE id=?',[req.params.id],err=>{
    if(err) return res.status(500).json({error:err.message});
    res.json({success:true});
  });
});

// ---- PRODUCTS CRUD ----
app.get('/products',(req,res)=>{
  db.all('SELECT * FROM products',[],(err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(rows);
  });
});

app.get('/products/:id',(req,res)=>{
  db.get('SELECT * FROM products WHERE id=?',[req.params.id],(err,row)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(row);
  });
});

app.post('/products',(req,res)=>{
  const {name,code,price,stock,imgData} = req.body;
  db.run('INSERT INTO products (name,code,price,stock,imgData) VALUES (?,?,?,?,?)',[name,code,price,stock,imgData||''],function(err){
    if(err) return res.status(500).json({error:err.message});
    res.json({id:this.lastID});
  });
});

app.put('/products/:id',(req,res)=>{
  const {name,code,price,stock,imgData} = req.body;
  // If imgData is empty string, keep existing image
  if(!imgData){
    db.run('UPDATE products SET name=?,code=?,price=?,stock=? WHERE id=?',[name,code,price,stock,req.params.id],err=>{
      if(err) return res.status(500).json({error:err.message});
      res.json({success:true});
    });
  } else {
    db.run('UPDATE products SET name=?,code=?,price=?,stock=?,imgData=? WHERE id=?',[name,code,price,stock,imgData,req.params.id],err=>{
      if(err) return res.status(500).json({error:err.message});
      res.json({success:true});
    });
  }
});

app.delete('/products/:id',(req,res)=>{
  db.run('DELETE FROM products WHERE id=?',[req.params.id],err=>{
    if(err) return res.status(500).json({error:err.message});
    res.json({success:true});
  });
});

// ---- CLIENTS CRUD ----
app.get('/clients',(req,res)=>{
  db.all('SELECT * FROM clients',[],(err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(rows);
  });
});

app.get('/clients/:id',(req,res)=>{
  db.get('SELECT * FROM clients WHERE id=?',[req.params.id],(err,row)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(row);
  });
});

app.post('/clients',(req,res)=>{
  const {name,phone,email,address} = req.body;
  db.run('INSERT INTO clients (name,phone,email,address) VALUES (?,?,?,?)',[name,phone,email,address],function(err){
    if(err) return res.status(500).json({error:err.message});
    res.json({id:this.lastID});
  });
});

app.put('/clients/:id',(req,res)=>{
  const {name,phone,email,address} = req.body;
  db.run('UPDATE clients SET name=?,phone=?,email=?,address=? WHERE id=?',[name,phone,email,address,req.params.id],err=>{
    if(err) return res.status(500).json({error:err.message});
    res.json({success:true});
  });
});

app.delete('/clients/:id',(req,res)=>{
  db.run('DELETE FROM clients WHERE id=?',[req.params.id],err=>{
    if(err) return res.status(500).json({error:err.message});
    res.json({success:true});
  });
});

// ---- SALES ----
// create sale
app.post('/sales',(req,res)=>{
  const { clientId, vendedorId, items, payment } = req.body;
  let total=0;
  items.forEach(it=>{
    total += (Number(it.qty) * Number(it.price));
  });
  const commissionRate = 0.10; // 10% as requested
  const commission = total * commissionRate;
  const date = new Date().toISOString();

  db.run('INSERT INTO sales (clientId,vendedorId,payment,total,commission,date,status) VALUES (?,?,?,?,?,?,?)',
    [clientId,vendedorId,payment,total,commission,date,'ativo'], function(err){
      if(err) return res.status(500).json({error:err.message});
      const saleId = this.lastID;
      const stmt = db.prepare('INSERT INTO sale_items (saleId,productId,productName,qty,price,total) VALUES (?,?,?,?,?,?)');
      items.forEach(it=>{
        // try to get product name from products table if not provided
        let productName = it.productName || '';
        if(!productName){
          // synchronous get is not trivial; assume frontend sent name
          productName = '';
        }
        stmt.run(saleId,it.productId,productName,it.qty,it.price,(it.qty*it.price));
        // update stock (allow negative if wanted)
        db.run('UPDATE products SET stock = COALESCE(stock,0) - ? WHERE id=?',[it.qty,it.productId]);
      });
      stmt.finalize();
      res.json({saleId, total, commission});
  });
});

// get sales with optional filters (start, end, vendedorId) - only active sales
app.get('/sales',(req,res)=>{
  const { start,end,vendedorId } = req.query;
  let sql = `SELECT s.id, s.date, s.total, s.commission, s.status, u.name as vendedorName, c.name as clientName 
             FROM sales s
             LEFT JOIN users u ON s.vendedorId = u.id
             LEFT JOIN clients c ON s.clientId = c.id
             WHERE s.status = 'ativo'`;
  const params = [];
  if(start && end){
    sql += ' AND date(date) BETWEEN date(?) AND date(?)';
    params.push(start, end);
  }
  if(vendedorId){
    sql += ' AND vendedorId = ?';
    params.push(vendedorId);
  }
  db.all(sql, params, (err, rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(rows);
  });
});

// get sale detail by id (includes items)
app.get('/sales/:id',(req,res)=>{
  const id = req.params.id;
  db.get(`SELECT s.*, u.name as vendedorName, c.name as clientName, c.phone as clientPhone, c.address as clientAddress
          FROM sales s
          LEFT JOIN users u ON s.vendedorId = u.id
          LEFT JOIN clients c ON s.clientId = c.id
          WHERE s.id = ?`, [id], (err, sale)=>{
    if(err) return res.status(500).json({error:err.message});
    if(!sale) return res.status(404).json({error:'Venda não encontrada'});
    db.all('SELECT * FROM sale_items WHERE saleId = ?', [id], (err, items)=>{
      if(err) return res.status(500).json({error:err.message});
      sale.items = items;
      res.json(sale);
    });
  });
});

// delete sale (cancel) - restore stock
app.delete('/sales/:id',(req,res)=>{
  const saleId = req.params.id;
  
  // First get sale items to restore stock
  db.all('SELECT * FROM sale_items WHERE saleId = ?', [saleId], (err, items)=>{
    if(err) return res.status(500).json({error:err.message});
    
    // Restore stock for each item
    items.forEach(item => {
      db.run('UPDATE products SET stock = COALESCE(stock,0) + ? WHERE id = ?', [item.qty, item.productId]);
    });
    
    // Mark sale as cancelled
    db.run('UPDATE sales SET status = ? WHERE id = ?', ['excluida', saleId], (err)=>{
      if(err) return res.status(500).json({error:err.message});
      res.json({success: true, message: 'Venda cancelada e estoque restaurado'});
    });
  });
});

// ---- REPORTS ----
app.get('/sales-report',(req,res)=>{
  const { start,end,vendedorId } = req.query;
  let sql=`SELECT s.id,s.date,s.payment,s.total,s.commission,s.status,u.name as vendedorName,c.name as clientName 
           FROM sales s 
           LEFT JOIN users u ON s.vendedorId=u.id
           LEFT JOIN clients c ON s.clientId=c.id
           WHERE s.status = 'ativo'`;
  const params=[];
  if(start && end){ sql+=' AND date(date) BETWEEN date(?) AND date(?)'; params.push(start,end);}
  if(vendedorId){ sql+=' AND vendedorId=?'; params.push(vendedorId);}
  
  db.all(sql, params, (err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    
    // Calculate totals
    let totalVendas = 0;
    let totalComissao = 0;
    rows.forEach(row => {
      totalVendas += row.total;
      totalComissao += row.commission;
    });
    
    res.json({
      success:true, 
      report:rows,
      totals: {
        totalVendas: totalVendas,
        totalComissao: totalComissao,
        quantidadeVendas: rows.length
      }
    });
  });
});

// ---- STOCK ----
app.get('/stock-report',(req,res)=>{
  db.all('SELECT * FROM products',[],(err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json({success:true, stock:rows});
  });
});

app.listen(port,()=>console.log(`Servidor rodando na porta ${port}`));
