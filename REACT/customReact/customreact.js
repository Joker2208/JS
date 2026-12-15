function customRender(reactElement,container) {

    //Problem Code with attribute

    // const domElement = document.createElement(reactElement.type);
    // domElement.innerHTML = reactElement.children;
    // domElement.setAttribute('href',reactElement.props.href);
    // domElement.setAttribute('target',reactElement.props.target);

    // container.appendChild(domElement);

    

}

const reactElement = {
    type : 'a',
    props : {
        href : 'google.com', 
        target : '_blank'
    },
    children : "Click me"
}

const mainContainer = document.querySelector('#root');

customRender(reactElement,mainContainer)
