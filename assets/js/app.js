const API_PRODUCTOS = 'https://dummyjson.com/products';
const grid = document.querySelector('#grid');
const buscar = document.querySelector('#buscar');
const cartCountEl = document.querySelector('#cart-count');
const statusEl = document.querySelector('#status');

const estado = {
	productos: [],
	productosFiltrados: [],
	contadorCarrito: Number(localStorage.getItem('cartCount')) || 0,
	cargando: false,
	error: ''
};

const formatearPrecio = (value) => new Intl.NumberFormat('es-ES', {
	style: 'currency',
	currency: 'USD'
}).format(value);

const limpiarNodo = (node) => {
	while (node.firstChild) {
		node.removeChild(node.firstChild);
	}
};

const establecerEstado = ({ tipo = 'info', mensaje = '', cargando = false } = {}) => {
	statusEl.className = `alert alert-${tipo} app__status${cargando ? '' : ' is-hidden'}`;
	limpiarNodo(statusEl);
	statusEl.hidden = !mensaje;

	if (!mensaje) {
		return;
	}

	if (cargando) {
		const spinner = document.createElement('span');
		spinner.className = 'spinner-border spinner-border-sm app__spinner me-2';
		spinner.setAttribute('aria-hidden', 'true');
		statusEl.append(spinner, document.createTextNode(mensaje));
		return;
	}

	statusEl.textContent = mensaje;
	grid.setAttribute('aria-busy', String(cargando));
};

const actualizarCarrito = () => {
	cartCountEl.textContent = String(estado.contadorCarrito);
	localStorage.setItem('cartCount', String(estado.contadorCarrito));
};

const renderizarVacio = (mensaje, esError = false) => {
	const col = document.createElement('div');
	col.className = 'col-12';

	const empty = document.createElement('div');
	empty.className = `app__empty${esError ? ' app__empty--error' : ''}`;
	empty.setAttribute('role', 'alert');
	empty.textContent = mensaje;

	col.appendChild(empty);
	grid.replaceChildren(col);
};

const crearTarjetaProducto = ({
	id,
	title,
	description,
	price,
	category,
	brand,
	rating,
	stock,
	thumbnail,
	images,
	discountPercentage,
	availabilityStatus
}) => {
	const imageSrc = thumbnail || images?.[0] || '';

	const col = document.createElement('article');
	col.className = 'col';

	const card = document.createElement('div');
	card.className = 'card h-100 product-card';

	const media = document.createElement('div');
	media.className = 'product-card__media';

	const image = document.createElement('img');
	image.className = 'product-card__image';
	image.src = imageSrc;
	image.alt = title;
	image.loading = 'lazy';
	image.decoding = 'async';
	image.width = 320;
	image.height = 320;

	const body = document.createElement('div');
	body.className = 'card-body product-card__body';

	const categoryElement = document.createElement('p');
	categoryElement.className = 'product-card__category';
	categoryElement.textContent = category;

	const titleElement = document.createElement('h2');
	titleElement.className = 'product-card__title h5';
	titleElement.title = title;
	titleElement.textContent = title;

	const descriptionElement = document.createElement('p');
	descriptionElement.className = 'product-card__description';
	descriptionElement.textContent = description;

	const firstDetails = document.createElement('div');
	firstDetails.className = 'product-card__details';

	const brandElement = document.createElement('span');
	brandElement.textContent = `Marca: ${brand || 'N/D'}`;

	const stockElement = document.createElement('span');
	stockElement.textContent = `Stock: ${stock}`;

	firstDetails.append(brandElement, stockElement);

	const secondDetails = document.createElement('div');
	secondDetails.className = 'product-card__details';

	const ratingElement = document.createElement('span');
	ratingElement.textContent = `Rating: ${rating.toFixed(1)}`;

	const availabilityElement = document.createElement('span');
	availabilityElement.textContent = availabilityStatus;

	secondDetails.append(ratingElement, availabilityElement);

	const meta = document.createElement('div');
	meta.className = 'product-card__meta mt-auto';

	const priceElement = document.createElement('span');
	priceElement.className = 'product-card__price';
	priceElement.textContent = formatearPrecio(price);

	const discountElement = document.createElement('span');
	discountElement.className = 'badge text-bg-success';
	discountElement.textContent = `-${discountPercentage.toFixed(0)}%`;

	meta.append(priceElement, discountElement);

	const button = document.createElement('button');
	button.className = 'btn btn-dark product-card__button';
	button.type = 'button';
	button.dataset.id = String(id);
	button.dataset.price = String(price);
	button.textContent = 'Agregar';

	media.appendChild(image);
	body.append(categoryElement, titleElement, descriptionElement, firstDetails, secondDetails, meta, button);
	card.append(media, body);
	col.appendChild(card);

	return col;
};

const renderizarProductos = (items) => {
	if (!items.length) {
		renderizarVacio('No se encontraron productos con ese criterio.');
		return;
	}

	const fragment = document.createDocumentFragment();
	items.forEach((item) => {
		fragment.appendChild(crearTarjetaProducto(item));
	});
	grid.replaceChildren(fragment);
};

const aplicarFiltro = (consulta) => {
	const consultaNormalizada = consulta.trim().toLowerCase();
	estado.productosFiltrados = estado.productos.filter(({ title, category, brand, description }) => {
		const textoBuscable = `${title} ${category} ${brand || ''} ${description}`.toLowerCase();
		return textoBuscable.includes(consultaNormalizada);
	});

	renderizarProductos(estado.productosFiltrados);
};

const establecerEstadoCarga = () => {
	estado.cargando = true;
	establecerEstado({ tipo: 'info', mensaje: 'Cargando productos...', cargando: true });
	renderizarVacio('Cargando productos...');
};

const establecerEstadoError = (mensaje) => {
	estado.error = mensaje;
	establecerEstado({ tipo: 'danger', mensaje, cargando: false });
	renderizarVacio(mensaje, true);
};

const obtenerProductos = async () => {
	establecerEstadoCarga();

	try {
		const response = await fetch(API_PRODUCTOS, { headers: { Accept: 'application/json' } });
		if (!response.ok) {
			throw new Error('Error al cargar productos');
		}

		const data = await response.json();
		estado.productos = Array.isArray(data.products) ? data.products : [];
		estado.productosFiltrados = estado.productos;
		estado.cargando = false;
		establecerEstado({ mensaje: '', cargando: false });
		renderizarProductos(estado.productosFiltrados);
	} catch (error) {
		establecerEstadoError(error.message || 'No se pudieron cargar los productos');
	}
};

buscar.addEventListener('input', ({ target: { value } }) => {
	aplicarFiltro(value);
});

grid.addEventListener('click', (event) => {
	const button = event.target.closest('button[data-id]');
	if (!button) {
		return;
	}

	estado.contadorCarrito += 1;
	actualizarCarrito();

	const originalText = button.textContent;
	button.textContent = 'Agregado!';
	button.setAttribute('aria-live', 'polite');
	setTimeout(() => {
		button.textContent = originalText;
	}, 800);
});

actualizarCarrito();
obtenerProductos();
