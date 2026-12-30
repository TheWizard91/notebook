import React from 'react';

function Footer () {
    return (
        <div className="ui vertical footer segment form-page notebook-footer">
            <div className="ui container notebook-footer__container">
                <div id="stayConnectedId">
                    <h1 id="connect" className="ui header">Stay Connected</h1>
                </div>
                <div id="links">
                    <a
                        href="https://www.linkedin.com/in/emmanuel-kofi-agyapong-783807bb/"
                        id="linkedinIcon"
                        className="ui circular icon button notebook-footer__button"
                        aria-label="Checkout my LinkedIn."
                        data-tooltip="Checkout my LinkedIn."
                        data-position="top center">
                        <i className="linkedin icon" aria-hidden="true"></i>
                    </a>
                    <a
                        href="https://github.com/TheWizard91"
                        id="githubIcon"
                        className="ui circular icon button notebook-footer__button"
                        aria-label="Checkout my Github repos."
                        data-tooltip="Checkout my Github repos."
                        data-position="top center">
                        <i className="github alternate icon" aria-hidden="true"></i>
                    </a>
                    <a
                        href="https://github.com/TheWizard91"
                        id="emailIcon"
                        className="ui circular icon button notebook-footer__button"
                        aria-label="Send me an email."
                        data-tooltip="Send me an email."
                        data-position="top center">
                        <i className="envelope icon" aria-hidden="true"></i>
                    </a>
                </div>
            </div>
        </div>
    )
}

export default Footer