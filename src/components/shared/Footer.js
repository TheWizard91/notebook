import React from 'react';

function Footer () {
    const width = "0.5rem"
    const footer_width = "100%"
    const paddingR = "0px"
    const buttonSize = "large"

    return (
        <center>
            <div className = "ui vertical footer segment form-page notebook-footer" style = {{width:footer_width,paddingRight:paddingR,}}>
                <div className = "ui container" style = {{marginLeft:"0px"}}>
                    <div id = "stayConnectedId">
                        <h1 id = "connect" className = "ui header">Stay Connected</h1>
                    </div>
                    <div id = "links">
                        <a 
                            href = {"https://www.linkedin.com/in/emmanuel-kofi-agyapong-783807bb/"}
                            id = "linkedinIcon">
                            <button 
                                className = "ui circular linkedin icon button"
                                data-tooltip = "Checkout my LinkedIn." 
                                data-position = "top center"
                                style = {{marginRight:width}}> 
                                <i className = {buttonSize+" linkedin icon"}></i>
                            </button>
                        </a>
                        <a 
                            href = {"https://github.com/TheWizard91"}
                            id = "githubIcon">
                            <button 
                                className = "ui circular yellow github icon button"
                                data-tooltip = "Checkout my Github repos." 
                                data-position = "top center"
                                style = {{marginRight:width,marginLeft:width}}>
                                <i className = {buttonSize+" github alternate icon"}></i>
                            </button>
                        </a>
                            <a 
                                href = {"https://github.com/TheWizard91"}
                                id = "emailIcon">
                                <button 
                                    className = "ui circular green envelop icon button"
                                    data-tooltip = "Send me an email." 
                                    data-position = "top center"
                                    style = {{marginLeft:width}}>
                                    <i className = {buttonSize+" envelope icon"}></i>
                                </button>
                            </a>
                    </div>
                </div>
            </div>
        </center>
    )
}

export default Footer