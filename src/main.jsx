
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams
} from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';
import './styles.css';

// ------------------------------------
// SUPABASE CONNECTION
// ------------------------------------

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

const STORAGE_BUCKET = 'product-images';

const categories = [
  'Bouquets',
  'Gift Hampers',
  'Crochet Collection',
  'Personalised Gifts'
];

const subcats = {
  Bouquets: [
    'Pipe Cleaner Bouquets',
    'Crochet Bouquets',
    'Picture Bouquets',
    'Snack Bouquets',
    'Handmade Flower Bouquets',
    'Customised Bouquets',
    'Character-Themed Bouquets',
    'Mini Bouquets',
    'Premium Bouquets'
  ],
  'Gift Hampers': [
    'Birthday Hampers',
    'Chocolate Hampers',
    'Snack Hampers',
    'Friendship Hampers',
    'Anniversary Hampers',
    'Personalised Hampers',
    'Surprise Hampers',
    'Custom Gift Boxes',
    'Premium Hampers'
  ],
  'Crochet Collection': [
    'Crochet Flowers',
    'Crochet Bouquets',
    'Crochet Keychains',
    'Crochet Accessories',
    'Customised Crochet Gifts',
    'Other Handmade Creations'
  ],
  'Personalised Gifts': [
    'Photo Gifts',
    'Picture Bouquets',
    'Custom Message Cards',
    'Birthday Gifts',
    'Anniversary Gifts',
    'Friendship Gifts',
    'Romantic Gifts',
    'Special Surprise Gifts'
  ]
};

const defaultSettings = {
  announcement: 'Handmade with love, specially for your special moments ♡',
  instagram: 'https://instagram.com/themieloraworld',
  businessEmail: ''
};

const about = `Welcome to The Melora World – a little world of handmade happiness.

We believe that the smallest gestures can create the most beautiful memories.

From handmade bouquets and adorable crochet creations to personalised gifts and thoughtfully curated hampers, every creation is made with love, creativity and attention to detail.

Whether you are celebrating a birthday, surprising your favourite person or simply making someone's day, we are here to make your moments extra special.

Because every gift deserves a little love.`;

const seedProducts = [];

// ------------------------------------
// LOCAL STORAGE HELPERS
// ------------------------------------

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const saveLocal = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Local storage error:', error);
  }
};

// ------------------------------------
// DATABASE DATA CONVERSION
// ------------------------------------

function formatProduct(product) {
  return {
    ...product,
    image: product.image_url || product.image || '',
    image_url: product.image_url || product.image || ''
  };
}

function formatReview(review) {
  return {
    ...review,
    text: review.text || ''
  };
}

// ------------------------------------
// MAIN APP
// ------------------------------------

function App() {
  const [products, setProducts] = useState(() =>
    read('mielora_products', seedProducts)
  );

  const [cart, setCart] = useState(() =>
    read('mielora_cart', [])
  );

  const [enquiries, setEnquiries] = useState(() =>
    read('mielora_enquiries', [])
  );

  const [reviews, setReviews] = useState(() =>
    read('mielora_reviews', [])
  );

  const [settings, setSettings] = useState(() =>
    read('mielora_settings', defaultSettings)
  );

  const [dataLoaded, setDataLoaded] = useState(false);

  // Save local copies for offline/local preview use.
  useEffect(() => saveLocal('mielora_products', products), [products]);
  useEffect(() => saveLocal('mielora_cart', cart), [cart]);
  useEffect(() => saveLocal('mielora_enquiries', enquiries), [enquiries]);
  useEffect(() => saveLocal('mielora_reviews', reviews), [reviews]);
  useEffect(() => saveLocal('mielora_settings', settings), [settings]);

  // Load website data from Supabase.
  useEffect(() => {
    let active = true;

    async function loadWebsiteData() {
      if (!supabase) {
        setDataLoaded(true);
        return;
      }

      try {
        const [productResult, reviewResult, settingResult] =
          await Promise.all([
            supabase
              .from('products')
              .select('*')
              .order('created_at', { ascending: false }),

            supabase
              .from('reviews')
              .select('*')
              .order('created_at', { ascending: false }),

            supabase
              .from('site_settings')
              .select('*')
          ]);

        if (productResult.error) throw productResult.error;
        if (reviewResult.error) throw reviewResult.error;
        if (settingResult.error) throw settingResult.error;

        if (!active) return;

        setProducts((productResult.data || []).map(formatProduct));
        setReviews((reviewResult.data || []).map(formatReview));

        const loadedSettings = { ...defaultSettings };

        (settingResult.data || []).forEach(item => {
          loadedSettings[item.key] = item.value;
        });

        setSettings(loadedSettings);
      } catch (error) {
        console.error('Website data loading error:', error);
      } finally {
        if (active) setDataLoaded(true);
      }
    }

    loadWebsiteData();

    return () => {
      active = false;
    };
  }, []);

  // Add a product to the shopping bag.
  const add = (product, options = {}) => {
    setCart(old => {
      const key =
        product.id +
        '-' +
        (options.colour || '') +
        '-' +
        (options.size || '');

      const found = old.find(item => item.key === key);

      if (found) {
        return old.map(item =>
          item.key === key
            ? { ...item, qty: item.qty + Number(options.qty || 1) }
            : item
        );
      }

      return [
        ...old,
        {
          ...product,
          key,
          qty: Number(options.qty || 1),
          colour: options.colour || '',
          size: options.size || '',
          message: options.message || '',
          notes: options.notes || ''
        }
      ];
    });
  };

  const update = (key, qty) => {
    setCart(old =>
      qty <= 0
        ? old.filter(item => item.key !== key)
        : old.map(item =>
            item.key === key ? { ...item, qty } : item
          )
    );
  };

  // Submit an enquiry.
  const saveEnquiry = async data => {
    const record = {
      ...data,
      id: 'MW-' + Date.now().toString().slice(-8),
      status: 'New Enquiry',
      created_at: new Date().toISOString()
    };

    if (supabase) {
      const { error } = await supabase
        .from('enquiries')
        .insert(record);

      if (error) throw error;
    }

    setEnquiries(old => [record, ...old]);
    setCart([]);

    return record.id;
  };

  const value = {
    products,
    setProducts,
    cart,
    setCart,
    add,
    update,
    enquiries,
    setEnquiries,
    reviews,
    setReviews,
    settings,
    setSettings,
    saveEnquiry,
    supabase,
    dataLoaded
  };

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div className="announcement">{settings.announcement}</div>

      <Header cartCount={cart.reduce((n, item) => n + item.qty, 0)} />

      <Routes>
        <Route path="/" element={<Home {...value} />} />
        <Route path="/shop" element={<Shop {...value} />} />
        <Route path="/category/:category" element={<Shop {...value} />} />
        <Route path="/product/:id" element={<Product {...value} />} />
        <Route path="/cart" element={<Cart {...value} />} />
        <Route path="/checkout" element={<Checkout {...value} />} />
        <Route path="/confirmation/:id" element={<Confirmation />} />
        <Route path="/custom-enquiry" element={<CustomEnquiry {...value} />} />
        <Route
          path="/about"
          element={
            <Info
              title="A little world of handmade happiness"
              body={about}
            />
          }
        />
        <Route path="/contact" element={<Contact settings={settings} />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/privacy" element={<Policy title="Privacy Policy" />} />
        <Route
          path="/terms"
          element={<Policy title="Terms and Conditions" />}
        />
        <Route
          path="/shipping"
          element={<Policy title="Shipping and Delivery Policy" />}
        />
        <Route
          path="/returns"
          element={<Policy title="Cancellation and Return Policy" />}
        />
        <Route path="/admin" element={<Admin {...value} />} />
        <Route
          path="*"
          element={
            <Info
              title="Page not found"
              body="We couldn't find that page. Explore our collections instead."
            />
          }
        />
      </Routes>

      <Footer settings={settings} />
    </BrowserRouter>
  );
}

// ------------------------------------
// HEADER
// ------------------------------------

function Header({ cartCount }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="header">
      <Link to="/" className="brand">
        <span className="brand-mark">♡</span>
        <span>
          THE MELORA WORLD
          <small>Little Things, Made With Love.</small>
        </span>
      </Link>

      <button
        className="menu-toggle"
        onClick={() => setOpen(!open)}
        aria-label="Toggle menu"
      >
        ☰
      </button>

      <nav className={open ? 'nav open' : 'nav'}>
        {[
          ['Home', '/'],
          ['Shop All', '/shop'],
          ['Bouquets', '/category/Bouquets'],
          ['Hampers', '/category/Gift Hampers'],
          ['Crochet', '/category/Crochet Collection'],
          ['Personalised Gifts', '/category/Personalised Gifts'],
          ['About', '/about'],
          ['Contact', '/contact']
        ].map(([title, url]) => (
          <NavLink
            key={url}
            to={url}
            onClick={() => setOpen(false)}
          >
            {title}
          </NavLink>
        ))}

        <Link className="cart-link" to="/cart">
          Bag <b>{cartCount}</b>
        </Link>
      </nav>
    </header>
  );
}

// ------------------------------------
// FOOTER
// ------------------------------------

function Footer({ settings }) {
  return (
    <footer className="footer">
      <div>
        <div className="footer-brand">THE MELORA WORLD ♡</div>
        <p>Little Things, Made With Love.</p>
        <p>A little world of handmade happiness.</p>
      </div>

      <div>
        <h4>Explore</h4>
        <Link to="/shop">Shop All</Link>
        <Link to="/category/Bouquets">Bouquets</Link>
        <Link to="/category/Gift Hampers">Gift Hampers</Link>
        <Link to="/category/Crochet Collection">Crochet</Link>
      </div>

      <div>
        <h4>Help</h4>
        <Link to="/faq">FAQ</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/shipping">Shipping</Link>
        <Link to="/returns">Returns</Link>
      </div>

      <div>
        <h4>Find us</h4>
        <a href={settings.instagram} target="_blank" rel="noreferrer">
          Instagram ↗
        </a>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/admin">Admin</Link>
      </div>

      <div className="copyright">
        © {new Date().getFullYear()} THE MELORA WORLD. Made with love ♡
      </div>
    </footer>
  );
}

// ------------------------------------
// HOME PAGE
// ------------------------------------

function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">
          HANDMADE WITH LOVE · MADE JUST FOR YOU
        </span>

        <h1>
          Make every moment
          <br />
          <em>a little more special.</em>
        </h1>

        <p>
          Thoughtfully handmade bouquets, beautiful hampers and personalised
          gifts, created to make your loved ones smile.
        </p>

        <div className="actions">
          <Link className="btn" to="/shop">
            Explore Collection
          </Link>

          <Link className="btn btn-outline" to="/custom-enquiry">
            Create Your Custom Gift
          </Link>
        </div>

        <div className="hero-note">
          ♡ Thoughtful gifts for your favourite people
        </div>
      </div>

      <div className="hero-art">
        <div className="hero-orbit orbit-one"></div>
        <div className="hero-orbit orbit-two"></div>
        <div className="hero-stamp">
          MADE
          <br />
          WITH
          <br />
          LOVE ♡
        </div>
        <div className="hero-flower">✿</div>
        <div className="hero-caption">
          A little something
          <br />
          to make them smile.
        </div>
      </div>
    </section>
  );
}

function Home(v) {
  return (
    <>
      <Hero />

      <section className="section">
        <SectionHead
          eyebrow="A LITTLE SOMETHING FOR EVERYONE"
          title="Find your kind of happy"
          text="Thoughtful little treasures, made to celebrate life's sweetest moments."
        />

        <div className="category-grid">
          {categories.map((category, index) => (
            <Link
              className={'category-card cat-' + index}
              to={'/category/' + encodeURIComponent(category)}
              key={category}
            >
              <span className="category-symbol">
                {['✿', '♡', '❀', '✧'][index]}
              </span>
              <span>{category}</span>
              <small>Explore collection ↗</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="section blush-section">
        <SectionHead
          eyebrow="MADE WITH EXTRA LOVE"
          title="A few little favourites"
          text="Our collection is ready for your creativity. Add your handmade pieces from the admin dashboard."
        />

        <ProductGrid
          products={v.products.filter(p => p.featured || p.bestseller).slice(0, 4)}
          empty="Your featured pieces will appear here once you add products in the admin dashboard."
        />
      </section>

      <section className="section">
        <div className="custom-banner">
          <div>
            <span className="eyebrow">DREAM IT · WE'LL MAKE IT</span>
            <h2>
              Your ideas,
              <br />
              <em>our creativity.</em>
            </h2>
            <p>
              Have a special colour, theme or little detail in mind? Let's
              create a gift that feels completely yours.
            </p>
            <Link className="btn" to="/custom-enquiry">
              Create Your Own Gift
            </Link>
          </div>

          <div className="banner-art">
            ♡<span>made<br />for you</span>✿
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHead
          eyebrow="THE MELORA PROMISE"
          title="Little details. Lots of love."
        />

        <div className="promise-grid">
          {[
            ['♡', 'Handmade with love', 'Every creation gets thoughtful attention.'],
            ['✧', 'Made just for you', 'Personalise the details to make it yours.'],
            ['✿', 'Thoughtful gifting', 'For the moments worth remembering.'],
            ['☼', 'Personal attention', 'We care about every little order.']
          ].map(item => (
            <div className="promise" key={item[1]}>
              <span>{item[0]}</span>
              <h3>{item[1]}</h3>
              <p>{item[2]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section blush-section">
        <SectionHead
          eyebrow="KIND WORDS"
          title="Love notes from our customers"
          text="A little space for genuine customer feedback."
        />

        <div className="review-grid">
          {v.reviews.length ? (
            v.reviews.map(review => (
              <blockquote key={review.id}>
                “{review.text}”
                <b>{review.name}</b>
              </blockquote>
            ))
          ) : (
            <p className="empty-note">
              Customer reviews will appear here once added through the admin
              dashboard.
            </p>
          )}
        </div>
      </section>

      <section className="instagram-strip">
        <span>FOLLOW ALONG</span>
        <h2>A little world full of happiness ♡</h2>
        <a href={v.settings.instagram} target="_blank" rel="noreferrer">
          @themieloraworld ↗
        </a>
      </section>
    </>
  );
}

// ------------------------------------
// SHARED SECTION COMPONENTS
// ------------------------------------

function SectionHead({ eyebrow, title, text }) {
  return (
    <div className="section-head">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

function ProductGrid({ products, empty }) {
  return products.length ? (
    <div className="product-grid">
      {products.map(product => (
        <ProductCard p={product} key={product.id} />
      ))}
    </div>
  ) : (
    <div className="empty-products">
      <span>✿</span>
      <p>{empty || 'New handmade favourites are coming soon.'}</p>
      <Link to="/admin">Add products in Admin ↗</Link>
    </div>
  );
}

function ProductCard({ p }) {
  return (
    <Link to={'/product/' + p.id} className="product-card">
      <ProductImage p={p} />

      <div className="product-meta">
        <span>{p.category}</span>
        <h3>{p.name}</h3>
        <b>
          {p.price != null
            ? '₹' + Number(p.price).toLocaleString('en-IN')
            : 'Price on enquiry'}
        </b>
      </div>
    </Link>
  );
}

function ProductImage({ p }) {
  const image = p.image_url || p.image;

  return image ? (
    <img className="product-image" src={image} alt={p.name} />
  ) : (
    <div className="product-placeholder">
      <span>✿</span>
      <small>Product Image Coming Soon</small>
    </div>
  );
}

// ------------------------------------
// SHOP PAGE
// ------------------------------------

function Shop({ products }) {
  const { category } = useParams();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('new');

  const list = useMemo(() => {
    let result = products.filter(
      p =>
        (!category || p.category === category) &&
        `${p.name} ${p.category} ${p.subcategory || ''}`
          .toLowerCase()
          .includes(q.toLowerCase())
    );

    if (sort === 'low') {
      result.sort((a, b) => (a.price || 0) - (b.price || 0));
    }

    if (sort === 'high') {
      result.sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    return result;
  }, [products, category, q, sort]);

  return (
    <main className="page">
      <SectionHead
        eyebrow="THE COLLECTION"
        title={category || 'Shop all'}
        text="Find something thoughtful for every lovely little occasion."
      />

      <div className="shop-tools">
        <input
          placeholder="Search the collection…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />

        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="new">Recently added</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>

      <div className="category-pills">
        <Link to="/shop">All</Link>
        {categories.map(c => (
          <Link to={'/category/' + encodeURIComponent(c)} key={c}>
            {c}
          </Link>
        ))}
      </div>

      <ProductGrid
        products={list}
        empty="No products found. Add your real products through the admin dashboard."
      />
    </main>
  );
}

// ------------------------------------
// PRODUCT DETAILS
// ------------------------------------

function Product({ products, add }) {
  const { id } = useParams();
  const p = products.find(x => String(x.id) === id);

  const [qty, setQty] = useState(1);
  const [colour, setColour] = useState('');
  const [size, setSize] = useState('');
  const [message, setMessage] = useState('');
  const [notes, setNotes] = useState('');

  if (!p) {
    return (
      <Info
        title="Product not found"
        body="This product may have been removed or is not available yet."
      />
    );
  }

  return (
    <main className="page product-detail">
      <div>
        <ProductImage p={p} />
      </div>

      <div className="product-info">
        <span className="eyebrow">
          {p.category}
          {p.subcategory ? ' · ' + p.subcategory : ''}
        </span>

        <h1>{p.name}</h1>

        <div className="detail-price">
          {p.price != null
            ? '₹' + Number(p.price).toLocaleString('en-IN')
            : 'Price on enquiry'}
        </div>

        <p>{p.description}</p>

        {p.colours && (
          <label>
            Colour
            <select value={colour} onChange={e => setColour(e.target.value)}>
              <option value="">Choose a colour</option>
              {p.colours.split(',').map(x => (
                <option key={x}>{x.trim()}</option>
              ))}
            </select>
          </label>
        )}

        {p.sizes && (
          <label>
            Size
            <select value={size} onChange={e => setSize(e.target.value)}>
              <option value="">Choose a size</option>
              {p.sizes.split(',').map(x => (
                <option key={x}>{x.trim()}</option>
              ))}
            </select>
          </label>
        )}

        <label>
          Personalised message
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Add a little note…"
          />
        </label>

        <label>
          Special instructions
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Any details you'd like us to know?"
          />
        </label>

        <div className="qty-row">
          <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <b>{qty}</b>
          <button onClick={() => setQty(qty + 1)}>+</button>
        </div>

        <button
          className="btn full"
          onClick={() => {
            add(p, { qty, colour, size, message, notes });
            alert('Added to your bag ♡');
          }}
        >
          Add to Cart
        </button>

        <p className="small-note">
          Your order details can be reviewed before submitting an enquiry.
        </p>
      </div>
    </main>
  );
}

// ------------------------------------
// CART
// ------------------------------------

function Cart({ cart, update }) {
  const total = cart.reduce(
    (n, p) => n + (Number(p.price) || 0) * p.qty,
    0
  );

  return (
    <main className="page narrow">
      <SectionHead
        eyebrow="YOUR LITTLE FINDS"
        title="Your shopping bag"
        text="Take a look at everything you've picked."
      />

      {cart.length ? (
        <>
          <div className="cart-list">
            {cart.map(p => (
              <div className="cart-item" key={p.key}>
                <ProductImage p={p} />

                <div className="cart-desc">
                  <h3>{p.name}</h3>
                  <small>{[p.colour, p.size].filter(Boolean).join(' · ')}</small>
                  <small>{p.message}</small>

                  <b>
                    {p.price != null
                      ? '₹' + Number(p.price).toLocaleString('en-IN')
                      : 'Price on enquiry'}
                  </b>

                  <div className="qty-row">
                    <button onClick={() => update(p.key, p.qty - 1)}>−</button>
                    <b>{p.qty}</b>
                    <button onClick={() => update(p.key, p.qty + 1)}>+</button>
                    <button
                      className="remove"
                      onClick={() => update(p.key, 0)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-total">
            <span>Subtotal</span>
            <b>₹{total.toLocaleString('en-IN')}</b>
          </div>

          <p className="small-note">
            Final pricing and availability will be confirmed after reviewing
            your enquiry.
          </p>

          <Link className="btn full" to="/checkout">
            Proceed to Order Details
          </Link>
        </>
      ) : (
        <div className="empty-products">
          <span>♡</span>
          <h3>Your bag is waiting for something lovely.</h3>
          <Link className="btn" to="/shop">
            Explore Collection
          </Link>
        </div>
      )}
    </main>
  );
}

// ------------------------------------
// CHECKOUT - ENQUIRY ONLY, NO PAYMENT
// ------------------------------------

function Checkout({ cart, saveEnquiry }) {
  const nav = useNavigate();

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    instagram: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    date: '',
    occasion: '',
    notes: ''
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const total = cart.reduce(
    (n, p) => n + (Number(p.price) || 0) * p.qty,
    0
  );

  const change = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const ref = await saveEnquiry({
        type: 'Order',
        customer: form,
        items: cart,
        total
      });

      nav('/confirmation/' + ref);
    } catch (err) {
      setError(err.message || 'Could not submit your enquiry. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!cart.length) {
    return (
      <Info
        title="Your bag is empty"
        body="Add a few lovely things before submitting an enquiry."
      />
    );
  }

  return (
    <main className="page narrow">
      <SectionHead
        eyebrow="ALMOST THERE"
        title="Your order details"
        text="Share your details so we can review your enquiry."
      />

      <div className="checkout-summary">
        <h3>Your selection</h3>

        {cart.map(p => (
          <p key={p.key}>
            {p.qty} × {p.name}
            <b>
              {p.price != null
                ? '₹' + (p.price * p.qty).toLocaleString('en-IN')
                : 'On enquiry'}
            </b>
          </p>
        ))}

        <hr />
        <b>Subtotal: ₹{total.toLocaleString('en-IN')}</b>
      </div>

      <form className="form" onSubmit={submit}>
        <h3>Personal details</h3>

        <div className="form-grid">
          <Field label="Full name" name="name" value={form.name} onChange={change} required />
          <Field label="Mobile number" name="mobile" value={form.mobile} onChange={change} required />
          <Field label="Email address" name="email" value={form.email} onChange={change} type="email" />
          <Field label="Instagram username" name="instagram" value={form.instagram} onChange={change} />
        </div>

        <h3>Delivery details</h3>

        <Field
          label="Complete delivery address"
          name="address"
          value={form.address}
          onChange={change}
          required
        />

        <div className="form-grid">
          <Field label="City" name="city" value={form.city} onChange={change} required />
          <Field label="State" name="state" value={form.state} onChange={change} required />
          <Field label="Pincode" name="pincode" value={form.pincode} onChange={change} required />
          <Field label="Preferred delivery date" name="date" value={form.date} onChange={change} type="date" />
        </div>

        <h3>Order details</h3>

        <Field
          label="Occasion"
          name="occasion"
          value={form.occasion}
          onChange={change}
          options={[
            'Birthday',
            'Anniversary',
            'Friendship',
            'Valentine’s Day',
            'Graduation',
            'Wedding',
            'Festival',
            'Just Because',
            'Other'
          ]}
        />

        <Field
          label="Additional instructions"
          name="notes"
          value={form.notes}
          onChange={change}
          area
        />

        <p className="small-note">
          Submitting this form sends an order enquiry. Your order is not
          confirmed until we contact you.
        </p>

        {error && <p className="error">{error}</p>}

        <button className="btn full" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit Order Enquiry'}
        </button>
      </form>
    </main>
  );
}

// ------------------------------------
// REUSABLE FORM FIELD
// ------------------------------------

function Field({
  label,
  name,
  value,
  onChange,
  required,
  type = 'text',
  area,
  options
}) {
  return (
    <label className="field">
      {label}

      {options ? (
        <select
          name={name}
          value={value}
          onChange={onChange}
          required={required}
        >
          <option value="">Select {label.toLowerCase()}</option>
          {options.map(option => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : area ? (
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          required={required}
        />
      ) : (
        <input
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          type={type}
        />
      )}
    </label>
  );
}

// ------------------------------------
// CONFIRMATION PAGE
// ------------------------------------

function Confirmation() {
  const { id } = useParams();

  return (
    <main className="page narrow confirmation">
      <div className="confirm-icon">♡</div>
      <span className="eyebrow">THANK YOU</span>
      <h1>Your enquiry is received!</h1>

      <p>
        Thank you for choosing The Melora World. We have received your details
        and will review your request before contacting you.
      </p>

      <div className="reference">
        Enquiry reference <b>{id}</b>
      </div>

      <Link className="btn" to="/shop">
        Continue Exploring
      </Link>
    </main>
  );
}

// ------------------------------------
// CUSTOM GIFT ENQUIRY
// ------------------------------------

function CustomEnquiry({ saveEnquiry }) {
  const [f, setF] = useState({
    name: '',
    mobile: '',
    occasion: '',
    type: '',
    colours: '',
    budget: '',
    message: '',
    notes: ''
  });

  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ch = e => {
    setF({ ...f, [e.target.name]: e.target.value });
  };

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      await saveEnquiry({
        type: 'Custom Gift',
        customer: f,
        items: [],
        total: 0
      });

      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not submit your enquiry. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page narrow">
      <SectionHead
        eyebrow="MADE JUST FOR YOU"
        title="Create something special"
        text="Have something in mind? Tell us your idea and let's make it lovely."
      />

      {done ? (
        <div className="confirmation">
          <div className="confirm-icon">♡</div>
          <h2>Your custom enquiry has been received.</h2>
          <p>We'll review your idea and get back to you.</p>
        </div>
      ) : (
        <form className="form" onSubmit={submit}>
          <div className="form-grid">
            <Field label="Customer name" name="name" value={f.name} onChange={ch} required />
            <Field label="Mobile number" name="mobile" value={f.mobile} onChange={ch} required />

            <Field
              label="Occasion"
              name="occasion"
              value={f.occasion}
              onChange={ch}
              options={[
                'Birthday',
                'Anniversary',
                'Friendship',
                'Valentine’s Day',
                'Graduation',
                'Wedding',
                'Festival',
                'Just Because'
              ]}
            />

            <Field label="Gift type" name="type" value={f.type} onChange={ch} />
            <Field label="Preferred colours" name="colours" value={f.colours} onChange={ch} />
            <Field label="Budget range (₹)" name="budget" value={f.budget} onChange={ch} />
          </div>

          <Field label="Personalised message" name="message" value={f.message} onChange={ch} area />
          <Field label="Additional instructions" name="notes" value={f.notes} onChange={ch} area />

          {error && <p className="error">{error}</p>}

          <button className="btn full" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit Custom Enquiry'}
          </button>
        </form>
      )}
    </main>
  );
}

// ------------------------------------
// INFORMATION PAGES
// ------------------------------------

function Info({ title, body }) {
  return (
    <main className="page narrow info-page">
      <span className="eyebrow">THE MELORA WORLD</span>
      <h1>{title}</h1>
      <p>{body}</p>
      <Link className="btn" to="/shop">
        Explore Collection
      </Link>
    </main>
  );
}

function Contact({ settings }) {
  return (
    <main className="page narrow">
      <SectionHead
        eyebrow="WE'D LOVE TO HEAR FROM YOU"
        title="Get in touch"
        text="Have a question about a product or a custom idea? We'd love to hear from you."
      />

      <div className="contact-card">
        <p>Instagram</p>
        <a href={settings.instagram} target="_blank" rel="noreferrer">
          @themieloraworld ↗
        </a>

        {settings.businessEmail && (
          <>
            <p>Email</p>
            <a href={'mailto:' + settings.businessEmail}>
              {settings.businessEmail}
            </a>
          </>
        )}
      </div>

      <p className="small-note">
        Business contact details can be updated in the admin dashboard.
      </p>
    </main>
  );
}

function FAQ() {
  const questions = [
    [
      'Can I customise a gift?',
      'Yes! Use the Custom Gift Enquiry page to share your preferred colours, occasion, budget and ideas.'
    ],
    [
      'How do I place an order?',
      'Add your chosen products to the cart, review your selection and submit the order enquiry form.'
    ],
    [
      'Is my order confirmed immediately?',
      'No. We review each enquiry and contact you to confirm availability, final pricing and delivery details.'
    ],
    [
      'Can I request a delivery date?',
      'You can share your preferred delivery date in the order form. It will be confirmed after review.'
    ],
    [
      'Where can I see new products?',
      'Visit Shop All and follow @themieloraworld for updates.'
    ]
  ];

  return (
    <main className="page narrow">
      <SectionHead
        eyebrow="A FEW HELPFUL DETAILS"
        title="Frequently asked questions"
      />

      <div className="faq">
        {questions.map(item => (
          <details key={item[0]}>
            <summary>{item[0]}</summary>
            <p>{item[1]}</p>
          </details>
        ))}
      </div>
    </main>
  );
}

function Policy({ title }) {
  let content =
    title === 'Privacy Policy'
      ? 'We use the information you submit only to review and respond to your product and order enquiries. Customer information is stored securely and is not displayed publicly.'
      : title === 'Terms and Conditions'
        ? 'Product availability, customisation and final pricing are confirmed individually. Submitting an enquiry does not constitute order confirmation. Product photographs represent handmade work and small variations may occur.'
        : title === 'Shipping and Delivery Policy'
          ? 'Delivery availability, charges and timelines are confirmed after reviewing each enquiry. Share your preferred delivery date in the order form; it is subject to confirmation.'
          : 'Because products may be handmade and customised, please contact us promptly if you have a concern with an order. Cancellation and return requests are reviewed individually. Add your final business-specific policy before publishing.';

  return <Info title={title} body={content} />;
}

// ------------------------------------
// ADMIN DASHBOARD
// ------------------------------------

function Admin(v) {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('products');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const [draft, setDraft] = useState({
    name: '',
    category: categories[0],
    subcategory: '',
    price: '',
    description: '',
    colours: '',
    sizes: '',
    image: '',
    featured: false,
    bestseller: false
  });

  const [imageFile, setImageFile] = useState(null);

  const [review, setReview] = useState({
    name: '',
    text: ''
  });

  // Restore Supabase login session.
  useEffect(() => {
    if (!v.supabase) return;

    let active = true;

    v.supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });

    const {
      data: { subscription }
    } = v.supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [v.supabase]);

  // Load private enquiries after admin login.
  useEffect(() => {
    if (!v.supabase || !session) return;

    let active = true;

    async function loadEnquiries() {
      const { data, error } = await v.supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setMsg('Could not load enquiries: ' + error.message);
        return;
      }

      v.setEnquiries(data || []);
    }

    loadEnquiries();

    return () => {
      active = false;
    };
  }, [v.supabase, session]);

  const updateDraft = e => {
    setDraft({
      ...draft,
      [e.target.name]:
        e.target.type === 'checkbox'
          ? e.target.checked
          : e.target.value
    });
  };

  // Select image and show a local preview.
  const upload = e => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMsg('Please select a valid image.');
      return;
    }

    setImageFile(file);

    const reader = new FileReader();

    reader.onload = () => {
      setDraft(old => ({
        ...old,
        image: reader.result
      }));
    };

    reader.readAsDataURL(file);
  };

  // Upload image to Supabase Storage.
  const uploadProductImage = async file => {
    if (!v.supabase || !file) return '';

    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${crypto.randomUUID()}.${extension}`;

    const { error } = await v.supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    const { data } = v.supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  // Add a new product.
  const addProduct = async e => {
    e.preventDefault();
    setBusy(true);
    setMsg('');

    try {
      let imageUrl = '';

      if (imageFile) {
        imageUrl = await uploadProductImage(imageFile);
      }

      const product = {
        name: draft.name.trim(),
        category: draft.category,
        subcategory: draft.subcategory || null,
        price: draft.price === '' ? null : Number(draft.price),
        description: draft.description,
        colours: draft.colours,
        sizes: draft.sizes,
        image_url: imageUrl,
        featured: draft.featured,
        bestseller: draft.bestseller,
        available: true
      };

      let savedProduct;

      if (v.supabase) {
        const { data, error } = await v.supabase
          .from('products')
          .insert(product)
          .select()
          .single();

        if (error) throw error;

        savedProduct = formatProduct(data);
      } else {
        savedProduct = formatProduct({
          ...product,
          id: crypto.randomUUID(),
          created_at: new Date().toISOString()
        });
      }

      v.setProducts(old => [savedProduct, ...old]);

      setDraft({
        name: '',
        category: categories[0],
        subcategory: '',
        price: '',
        description: '',
        colours: '',
        sizes: '',
        image: '',
        featured: false,
        bestseller: false
      });

      setImageFile(null);
      setMsg('Product added successfully ♡');
    } catch (error) {
      setMsg('Could not add product: ' + error.message);
    } finally {
      setBusy(false);
    }
  };

  // Sign in.
  const login = async e => {
    e.preventDefault();
    setMsg('');

    if (!v.supabase) {
      setMsg('Connect Supabase and configure admin authentication first.');
      return;
    }

    setBusy(true);

    const { data, error } = await v.supabase.auth.signInWithPassword({
      email,
      password
    });

    setBusy(false);

    if (error) {
      setMsg(error.message);
    } else {
      setSession(data.session);
      setMsg('Signed in successfully.');
    }
  };

  // Sign out.
  const logout = async () => {
    if (v.supabase) {
      await v.supabase.auth.signOut();
    }

    setSession(null);
    setMsg('Signed out.');
  };

  // Delete product.
  const deleteProduct = async product => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;

    try {
      if (v.supabase) {
        const { error } = await v.supabase
          .from('products')
          .delete()
          .eq('id', product.id);

        if (error) throw error;
      }

      v.setProducts(old => old.filter(p => p.id !== product.id));
      setMsg('Product deleted.');
    } catch (error) {
      setMsg('Could not delete product: ' + error.message);
    }
  };

  // Update enquiry status.
  const updateEnquiryStatus = async (enquiry, status) => {
    try {
      if (v.supabase) {
        const { error } = await v.supabase
          .from('enquiries')
          .update({ status })
          .eq('id', enquiry.id);

        if (error) throw error;
      }

      v.setEnquiries(old =>
        old.map(item =>
          item.id === enquiry.id ? { ...item, status } : item
        )
      );
    } catch (error) {
      setMsg('Could not update enquiry: ' + error.message);
    }
  };

  // Add customer review.
  const addReview = async e => {
    e.preventDefault();
    setMsg('');

    try {
      let savedReview;

      if (v.supabase) {
        const { data, error } = await v.supabase
          .from('reviews')
          .insert(review)
          .select()
          .single();

        if (error) throw error;

        savedReview = formatReview(data);
      } else {
        savedReview = {
          ...review,
          id: crypto.randomUUID()
        };
      }

      v.setReviews(old => [savedReview, ...old]);
      setReview({ name: '', text: '' });
      setMsg('Review added.');
    } catch (error) {
      setMsg('Could not add review: ' + error.message);
    }
  };

  // Delete customer review.
  const deleteReview = async id => {
    try {
      if (v.supabase) {
        const { error } = await v.supabase
          .from('reviews')
          .delete()
          .eq('id', id);

        if (error) throw error;
      }

      v.setReviews(old => old.filter(item => item.id !== id));
      setMsg('Review deleted.');
    } catch (error) {
      setMsg('Could not delete review: ' + error.message);
    }
  };

  // Save individual website settings.
  const saveSettings = async e => {
    e.preventDefault();
    setMsg('');

    try {
      if (v.supabase) {
        const entries = Object.entries(v.settings).map(([key, value]) => ({
          key,
          value
        }));

        const { error } = await v.supabase
          .from('site_settings')
          .upsert(entries, { onConflict: 'key' });

        if (error) throw error;
      }

      setMsg('Settings saved successfully.');
    } catch (error) {
      setMsg('Could not save settings: ' + error.message);
    }
  };

  const isAdmin = !!session;

  return (
    <main className="page admin-page">
      <SectionHead
        eyebrow="YOUR LITTLE BUSINESS HQ"
        title="Admin dashboard"
        text="Manage your products, enquiries and website content."
      />

      {!isAdmin ? (
        <div className="admin-login">
          <h3>Admin sign in</h3>

          <p className="small-note">
            Connect your Supabase project and create an authorised admin
            account to access management tools.
          </p>

          <form className="form" onSubmit={login}>
            <Field
              label="Email"
              name="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              type="email"
            />

            <Field
              label="Password"
              name="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              type="password"
            />

            <button className="btn full" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {!v.supabase && (
            <p className="small-note">
              Supabase is not connected. Admin features require Supabase setup.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="admin-tabs">
            {['products', 'enquiries', 'reviews', 'settings'].map(t => (
              <button
                key={t}
                className={tab === t ? 'active' : ''}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}

            <button onClick={logout}>Sign out</button>
          </div>

          {tab === 'products' && (
            <div className="admin-content">
              <h3>Add a product</h3>

              <form className="form" onSubmit={addProduct}>
                <div className="form-grid">
                  <Field
                    label="Product name"
                    name="name"
                    value={draft.name}
                    onChange={updateDraft}
                    required
                  />

                  <Field
                    label="Category"
                    name="category"
                    value={draft.category}
                    onChange={updateDraft}
                    options={categories}
                  />

                  <Field
                    label="Subcategory"
                    name="subcategory"
                    value={draft.subcategory}
                    onChange={updateDraft}
                    options={subcats[draft.category]}
                  />

                  <Field
                    label="Price (₹)"
                    name="price"
                    value={draft.price}
                    onChange={updateDraft}
                    type="number"
                  />

                  <Field
                    label="Colours (comma separated)"
                    name="colours"
                    value={draft.colours}
                    onChange={updateDraft}
                  />

                  <Field
                    label="Sizes (comma separated)"
                    name="sizes"
                    value={draft.sizes}
                    onChange={updateDraft}
                  />
                </div>

                <Field
                  label="Description"
                  name="description"
                  value={draft.description}
                  onChange={updateDraft}
                  area
                />

                <label className="field">
                  Product photograph
                  <input
                    type="file"
                    accept="image/*"
                    onChange={upload}
                  />
                </label>

                {draft.image && (
                  <img
                    className="admin-preview"
                    src={draft.image}
                    alt="Product preview"
                  />
                )}

                <label>
                  <input
                    type="checkbox"
                    name="featured"
                    checked={draft.featured}
                    onChange={updateDraft}
                  />
                  Featured
                </label>

                <label>
                  <input
                    type="checkbox"
                    name="bestseller"
                    checked={draft.bestseller}
                    onChange={updateDraft}
                  />
                  Bestseller
                </label>

                <button className="btn" disabled={busy}>
                  {busy ? 'Saving…' : 'Save Product'}
                </button>
              </form>

              <h3>Current products</h3>

              {v.products.map(p => (
                <div className="admin-row" key={p.id}>
                  <span>
                    {p.name} · {p.category}
                  </span>

                  <button onClick={() => deleteProduct(p)}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="admin-content">
              <h3>Customer enquiries</h3>

              {v.enquiries.length ? (
                v.enquiries.map(item => (
                  <div className="admin-row" key={item.id}>
                    <div>
                      <b>{item.id}</b>
                      <p>
                        {item.customer?.name} · {item.customer?.mobile}
                      </p>
                      <small>{item.type || 'Order'}</small>
                    </div>

                    <select
                      value={item.status || 'New Enquiry'}
                      onChange={e =>
                        updateEnquiryStatus(item, e.target.value)
                      }
                    >
                      {[
                        'New Enquiry',
                        'Contacted',
                        'Order Confirmed',
                        'In Preparation',
                        'Dispatched',
                        'Delivered',
                        'Cancelled'
                      ].map(status => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                ))
              ) : (
                <p>No enquiries yet.</p>
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="admin-content">
              <h3>Add a customer review</h3>

              <form className="form" onSubmit={addReview}>
                <Field
                  label="Customer name"
                  name="name"
                  value={review.name}
                  onChange={e =>
                    setReview({ ...review, name: e.target.value })
                  }
                  required
                />

                <Field
                  label="Review"
                  name="text"
                  value={review.text}
                  onChange={e =>
                    setReview({ ...review, text: e.target.value })
                  }
                  required
                  area
                />

                <button className="btn">Add review</button>
              </form>

              {v.reviews.map(r => (
                <div className="admin-row" key={r.id}>
                  <span>
                    {r.name}: {r.text}
                  </span>

                  <button onClick={() => deleteReview(r.id)}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div className="admin-content">
              <h3>Website settings</h3>

              <form className="form" onSubmit={saveSettings}>
                <Field
                  label="Announcement bar"
                  name="announcement"
                  value={v.settings.announcement}
                  onChange={e =>
                    v.setSettings({
                      ...v.settings,
                      announcement: e.target.value
                    })
                  }
                />

                <Field
                  label="Instagram URL"
                  name="instagram"
                  value={v.settings.instagram}
                  onChange={e =>
                    v.setSettings({
                      ...v.settings,
                      instagram: e.target.value
                    })
                  }
                />

                <Field
                  label="Business email"
                  name="businessEmail"
                  value={v.settings.businessEmail}
                  onChange={e =>
                    v.setSettings({
                      ...v.settings,
                      businessEmail: e.target.value
                    })
                  }
                />

                <button className="btn">Save settings</button>
              </form>
            </div>
          )}
        </>
      )}

      {msg && <p className="admin-message">{msg}</p>}
    </main>
  );
}

// ------------------------------------
// APP ENTRY
// ------------------------------------

function Root() {
  return <App />;
}

createRoot(document.getElementById('root')).render(<Root />);
